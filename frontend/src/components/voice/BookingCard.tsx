import { CircleCheck } from "lucide-react";
import type { Booking } from "@/lib/types";

export function BookingCard({ booking }: { booking: Booking }) {
  return (
    <section
      aria-label="Booking confirmation"
      className="rounded-card border border-success bg-card p-5 shadow-card"
    >
      <div className="flex items-center gap-2 text-success">
        <CircleCheck className="size-5" strokeWidth={1.75} aria-hidden="true" />
        <h2 className="font-heading text-lg font-semibold">Booking confirmed</h2>
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted">Service</dt>
        <dd className="text-fg">{booking.service}</dd>
        <dt className="text-muted">When</dt>
        <dd className="text-fg">{booking.when}</dd>
        <dt className="text-muted">Name</dt>
        <dd className="text-fg">{booking.customer_name}</dd>
        <dt className="text-muted">Reference</dt>
        <dd className="font-mono text-fg">{booking.appointment_id.slice(0, 8)}</dd>
      </dl>
    </section>
  );
}
