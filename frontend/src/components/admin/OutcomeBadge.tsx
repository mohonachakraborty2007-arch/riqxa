import { cx } from "@/lib/cx";

const STYLES: Record<string, { label: string; dot: string }> = {
  booked: { label: "Booked", dot: "bg-success" },
  resolved: { label: "Resolved", dot: "bg-primary" },
  unresolved: { label: "Unresolved", dot: "bg-warning" },
  active: { label: "Active", dot: "bg-muted" },
};

export function OutcomeBadge({ outcome }: { outcome: string }) {
  const style = STYLES[outcome] ?? { label: outcome, dot: "bg-muted" };
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-2.5 py-0.5 text-xs font-medium text-fg">
      <span aria-hidden="true" className={cx("size-2 rounded-full", style.dot)} />
      {style.label}
    </span>
  );
}
