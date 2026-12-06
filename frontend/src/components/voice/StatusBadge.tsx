import { cx } from "@/lib/cx";
import type { Status } from "@/hooks/useVoiceSession";

const LABELS: Record<Status, string> = {
  idle: "Ready",
  listening: "Listening…",
  thinking: "Thinking…",
  speaking: "Speaking…",
  error: "Needs attention",
};

const DOTS: Record<Status, string> = {
  idle: "bg-muted",
  listening: "bg-primary",
  thinking: "bg-warning",
  speaking: "bg-success",
  error: "bg-danger",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm font-medium text-fg"
    >
      <span aria-hidden="true" className={cx("size-2 rounded-full", DOTS[status])} />
      {LABELS[status]}
    </span>
  );
}
