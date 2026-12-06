"use client";

import { useState } from "react";
import { ConversationsTable } from "@/components/admin/ConversationsTable";
import { Pagination } from "@/components/admin/Pagination";
import { QueryError } from "@/components/admin/QueryError";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { getConversations } from "@/lib/adminApi";
import type { Outcome } from "@/lib/adminTypes";

const PAGE_SIZE = 10;
const FILTERS: { value: Outcome | ""; label: string }[] = [
  { value: "", label: "All conversations" },
  { value: "booked", label: "Booked" },
  { value: "resolved", label: "Resolved" },
  { value: "unresolved", label: "Unresolved" },
  { value: "active", label: "Active" },
];

export default function ConversationsPage() {
  const [status, setStatus] = useState<Outcome | "">("");
  const [offset, setOffset] = useState(0);

  const query = useAdminQuery(`conversations:${status}:${offset}`, () =>
    getConversations({ status, limit: PAGE_SIZE, offset }),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold text-fg">Conversations</h1>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="status-filter" className="text-sm font-medium text-fg">
            Filter by outcome
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as Outcome | "");
              setOffset(0); // a new filter starts again from the first page
            }}
            className="h-10 rounded-control border border-line bg-card px-3 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        {query.loading && (
          <div className="flex flex-col gap-2" aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}
        {query.error && <QueryError error={query.error} onRetry={query.reload} />}
        {query.data && query.data.items.length === 0 && (
          <EmptyState
            title={status ? "No conversations match this filter" : "No conversations yet"}
            description={status ? "Try a different outcome." : "Try the voice demo to create one."}
          />
        )}
        {query.data && query.data.items.length > 0 && (
          <>
            <ConversationsTable items={query.data.items} />
            <Pagination offset={offset} pageSize={PAGE_SIZE} total={query.data.total} onChange={setOffset} />
          </>
        )}
      </Card>
    </div>
  );
}
