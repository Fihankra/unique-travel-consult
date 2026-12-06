import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

export function Logo({ inverted = false, className = "h-14 w-auto" }: { inverted?: boolean; className?: string }) {
  return (
    <Link href="/" className="inline-flex shrink-0" aria-label={`${site.name} home`}>
      <Image
        src={inverted ? "/brand/logo-white.png" : "/brand/logo.png"}
        alt={site.name}
        width={720}
        height={271}
        preload={!inverted}
        className={className}
      />
    </Link>
  );
}
