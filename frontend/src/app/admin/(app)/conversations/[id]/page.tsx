"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OutcomeBadge } from "@/components/admin/OutcomeBadge";
import { QueryError } from "@/components/admin/QueryError";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { getConversation } from "@/lib/adminApi";
import { cx } from "@/lib/cx";
import { formatDateTime, formatDuration } from "@/lib/format";

export default function ConversationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useAdminQuery(`conversation:${id}`, () => getConversation(id));
  const c = query.data;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/conversations" className="inline-flex items-center gap-1 text-sm font-medium text-link underline">
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
        All conversations
      </Link>

      {query.loading && (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {query.error &&
        (query.error.status === 404 ? (
          <EmptyState title="Conversation not found" description="It may have been removed or the link is wrong." />
        ) : (
          <QueryError error={query.error} onRetry={query.reload} />
        ))}

      {c && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl font-semibold text-fg">Conversation</h1>
            <OutcomeBadge outcome={c.outcome} />
          </div>

          <Card title="Details">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="text-muted">Started</dt><dd className="text-fg">{formatDateTime(c.created_at)}</dd></div>
              <div><dt className="text-muted">Duration</dt><dd className="text-fg">{formatDuration(c.duration_seconds)}</dd></div>
              <div><dt className="text-muted">Mode</dt><dd className="capitalize text-fg">{c.mode}</dd></div>
              <div><dt className="text-muted">Topic</dt><dd className="capitalize text-fg">{c.topic ?? "-"}</dd></div>
              <div><dt className="text-muted">Customer</dt><dd className="text-fg">{c.customer_name || "-"}</dd></div>
            </dl>
            <h2 className="mt-5 text-sm font-medium text-muted">Summary</h2>
            <p className="mt-1 text-sm text-fg">{c.summary ?? "No summary yet. The conversation has not been ended."}</p>
          </Card>

          {c.appointments.length > 0 && (
            <Card title="Appointment">
              <ul className="flex flex-col gap-3">
                {c.appointments.map((a) => (
                  <li key={a.id} className="text-sm text-fg">
                    <span className="font-medium">{a.service ?? "Appointment"}</span>
                    <span className="text-muted"> on </span>
                    {formatDateTime(a.starts_at)}
                    <span className="text-muted"> for </span>
                    {a.customer_name}
                    {a.contact && <span className="text-muted"> ({a.contact})</span>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Transcript">
            {c.messages.length === 0 ? (
              <EmptyState title="No messages" description="The visitor left without saying anything." />
            ) : (
              <ol className="flex flex-col gap-3">
                {c.messages.map((m) => (
                  <li key={m.id} className={cx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                    <p
                      className={cx(
                        "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm",
                        m.role === "user" ? "bg-primary text-white" : "border border-line bg-card-alt text-fg",
                      )}
                    >
                      <span className="sr-only">{m.role === "user" ? "Visitor: " : "Assistant: "}</span>
                      {m.content}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
