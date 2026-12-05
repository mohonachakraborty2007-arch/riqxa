import { cx } from "@/lib/cx";

export type BadgeTone = "resolved" | "unresolved" | "booked" | "active";

const tones: Record<BadgeTone, { label: string; dot: string; bg: string }> = {
    resolved: { label: "Resolved", dot: "bg-success", bg: "bg-success/15" },
    unresolved: { label: "Unresolved", dot: "bg-warning", bg: "bg-warning/15" },
    booked: { label: "Booked", dot: "bg-primary", bg: "bg-primary/15" },
    active: { label: "Active", dot: "bg-secondary", bg: "bg-secondary/15" },
};

export function Badge({ tone }: { tone: BadgeTone }) {
    const t = tones[tone];
    return (
        <span
            className={cx(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-fg",
                t.bg,
            )}
        >
            <span aria-hidden="true" className={cx("size-1.5 rounded-full", t.dot)} />
            {t.label}
        </span>
    );
}