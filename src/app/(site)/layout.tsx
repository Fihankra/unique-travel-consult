import { Suspense } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PageViewTracker } from "@/components/page-view-tracker";
import { WhatsAppButton } from "@/components/whatsapp-button";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}
