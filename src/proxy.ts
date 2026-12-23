import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { inspect, logSecurityEvent } from "@/lib/security";

// Runs before every page and API request:
// 1. Blocks and logs scanner probes, injection attempts and known attack tools.
// 2. Refreshes the Supabase session and sends signed-out visitors of /admin and /portal to log in.
//    (Pages and server actions still check the user's role themselves.)
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;

  const threat = inspect(pathname, search, request.headers.get("user-agent") ?? "");
  if (threat) {
    event.waitUntil(logSecurityEvent(request.headers, { ...threat, blocked: true, method: request.method, path: pathname + search }));
    return new NextResponse(threat.kind === "scanner_probe" ? "Not found" : "Forbidden", {
      status: threat.kind === "scanner_probe" ? 404 : 403,
      headers: { "Content-Type": "text/plain" },
    });
  }

  const isProtected = (pathname.startsWith("/admin") && pathname !== "/admin/login") || pathname.startsWith("/portal");
  if (!isProtected) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    const login = request.nextUrl.clone();
    login.pathname = pathname.startsWith("/admin") ? "/admin/login" : "/login";
    login.search = "";
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // Everything except Next.js build files, optimised images and the site icons.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|apple-icon\\.png|brand/).*)"],
};
