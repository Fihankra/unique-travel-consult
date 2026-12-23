import { Suspense } from "react";
import { redirect } from "next/navigation";
import { homeFor, requireStaff } from "@/lib/auth";

// /admin (the footer's Admin link): signed-out visitors are sent to login by the proxy;
// staff go to the first page their role allows.
export default function AdminHome() {
  return (
    <Suspense fallback={null}>
      <GoHome />
    </Suspense>
  );
}

async function GoHome(): Promise<null> {
  const staff = await requireStaff("/admin");
  redirect(homeFor(staff));
}
