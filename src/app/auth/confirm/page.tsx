import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { confirmLink } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

// One-time links land here. The link is only used when the person presses the button, so
// email security scanners that open links automatically can't use it up first.
export default function ConfirmPage(props: PageProps<"/auth/confirm">) {
  return (
    <main className="grid min-h-screen place-items-center bg-surface px-5 py-16">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center">
          <Logo className="h-14 w-auto" />
        </div>
        <div className="mt-8 rounded-card border border-line bg-white p-7">
          <h1 className="text-2xl font-extrabold">Welcome to your student portal</h1>
          <p className="mt-2 text-sm">Press continue to sign in. You&apos;ll then choose a password for next time.</p>
          <Suspense fallback={null}>
            <ConfirmForm searchParams={props.searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function ConfirmForm({ searchParams }: { searchParams: PageProps<"/auth/confirm">["searchParams"] }) {
  const sp = await searchParams;
  const value = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  return (
    <form action={confirmLink} className="mt-6">
      <input type="hidden" name="token_hash" value={value("token_hash")} />
      <input type="hidden" name="type" value={value("type")} />
      <input type="hidden" name="next" value={value("next") || "/portal/welcome"} />
      <button type="submit" className="w-full rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink-dark">
        Continue
      </button>
    </form>
  );
}
