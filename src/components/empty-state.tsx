import type { LucideIcon } from "lucide-react";

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-white px-6 py-14 text-center">
      <Icon className="mx-auto h-10 w-10 text-brand-dark" />
      <p className="mt-4 font-display text-lg font-bold text-ink">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm leading-relaxed">{children}</div>}
    </div>
  );
}
