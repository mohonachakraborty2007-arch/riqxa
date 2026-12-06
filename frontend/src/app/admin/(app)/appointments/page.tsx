"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "@/components/admin/Pagination";
import { QueryError } from "@/components/admin/QueryError";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { getAppointments } from "@/lib/adminApi";
import { formatDateTime } from "@/lib/format";

const PAGE_SIZE = 10;

export default function AppointmentsPage() {
  const [offset, setOffset] = useState(0);
  const query = useAdminQuery(`appointments:${offset}`, () => getAppointments({ limit: PAGE_SIZE, offset }));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold text-fg">Appointments</h1>

      <Card>
        {query.loading && (
          <div className="flex flex-col gap-2" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}
        {query.error && <QueryError error={query.error} onRetry={query.reload} />}
        {query.data && query.data.items.length === 0 && (
          <EmptyState title="No appointments yet" description="Bookings made in the demo will appear here." />
        )}
        {query.data && query.data.items.length > 0 && (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <caption className="sr-only">Booked appointments, newest first</caption>
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">Customer</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Contact</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Service</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Appointment time</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Booked on</th>
                    <th scope="col" className="py-2 font-medium"><span className="sr-only">Conversation</span></th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((a) => (
                    <tr key={a.id} className="border-b border-line last:border-0">
                      <td className="py-3 pr-4 text-fg">{a.customer_name}</td>
                      <td className="py-3 pr-4 text-fg">{a.contact ?? "-"}</td>
                      <td className="py-3 pr-4 text-fg">{a.service ?? "-"}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-fg">{formatDateTime(a.starts_at)}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-fg">{formatDateTime(a.created_at)}</td>
                      <td className="py-3">
                        {a.conversation_id && (
                          <Link href={`/admin/conversations/${a.conversation_id}`} className="font-medium text-link underline">
                            View<span className="sr-only"> conversation for {a.customer_name}</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination offset={offset} pageSize={PAGE_SIZE} total={query.data.total} onChange={setOffset} />
          </>
        )}
      </Card>
    </div>
  );
}
