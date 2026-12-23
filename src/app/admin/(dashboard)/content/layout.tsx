import { Suspense } from "react";
import { ContentTabs, TabsNav } from "./tabs";

export default function ContentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Website content</h1>
        <p className="mt-1 max-w-2xl text-sm">
          Everything here appears on the public website. Changes show straight
          away; hidden items stay saved but are not shown.
        </p>
      </div>
      <Suspense fallback={<TabsNav pathname={null} />}>
        <ContentTabs />
      </Suspense>
      {children}
    </div>
  );
}
