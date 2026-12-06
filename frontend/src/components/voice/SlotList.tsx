import { Button } from "@/components/ui/Button";
import { formatSlotDay, formatSlotTime } from "@/lib/format";
import type { Slot } from "@/lib/types";

type Props = {
  slots: Slot[] | null;
  failed: boolean;
  onRetry: () => void;
};

const MAX_DAYS = 4;

export function SlotList({ slots, failed, onRetry }: Props) {
  if (slots === null) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading open slots">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-8 animate-pulse rounded-control bg-card-alt" />
        ))}
      </div>
    );
  }

  if (failed) {
    return (
      <div className="flex flex-col items-start gap-2 text-sm text-muted">
        <p>Could not load the open slots.</p>
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (slots.length === 0) {
    return <p className="text-sm text-muted">There are no open slots right now.</p>;
  }

  // Group by day, keep the first few days only.
  const days = new Map<string, Slot[]>();
  for (const slot of slots) {
    const day = formatSlotDay(slot.starts_at);
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  const shown = [...days.entries()].slice(0, MAX_DAYS);

  return (
    <div className="flex flex-col gap-3">
      {shown.map(([day, list]) => (
        <div key={day}>
          <h3 className="text-sm font-medium text-fg">{day}</h3>
          <ul className="mt-1 flex flex-wrap gap-2">
            {list.map((slot) => (
              <li
                key={slot.id}
                className="rounded-control border border-line bg-card px-2.5 py-1 text-sm text-fg"
                title={slot.service}
              >
                {formatSlotTime(slot.starts_at)}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-xs text-muted">Times are in India time (IST). Say a time to book it.</p>
    </div>
  );
}
