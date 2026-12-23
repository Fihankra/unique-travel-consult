"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/components/admin/toaster";

// After creating a post the editor opens with ?saved=1: confirm it, then tidy the address.
export function SavedToast() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const saved = params.get("saved") === "1";
  useEffect(() => {
    if (!saved) return;
    toast("Post created.");
    router.replace(pathname, { scroll: false });
  }, [saved, router, pathname]);
  return null;
}
