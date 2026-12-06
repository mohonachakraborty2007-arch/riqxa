import Link from "next/link";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { AdminConversation } from "@/lib/adminTypes";
import { OutcomeBadge } from "./OutcomeBadge";

export function ConversationsTable({ items }: { items: AdminConversation[] }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <caption className="sr-only">Conversations, newest first</caption>
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">Started</th>
            <th scope="col" className="py-2 pr-4 font-medium">Outcome</th>
            <th scope="col" className="py-2 pr-4 font-medium">Topic</th>
            <th scope="col" className="py-2 pr-4 font-medium">Customer</th>
            <th scope="col" className="py-2 pr-4 font-medium">Duration</th>
            <th scope="col" className="py-2 pr-4 font-medium">Summary</th>
            <th scope="col" className="py-2 font-medium"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} className="border-b border-line align-top last:border-0">
              <td className="whitespace-nowrap py-3 pr-4 text-fg">{formatDateTime(c.created_at)}</td>
              <td className="py-3 pr-4"><OutcomeBadge outcome={c.outcome} /></td>
              <td className="py-3 pr-4 capitalize text-fg">{c.topic ?? "-"}</td>
              <td className="py-3 pr-4 text-fg">{c.customer_name || "-"}</td>
              <td className="whitespace-nowrap py-3 pr-4 text-fg">{formatDuration(c.duration_seconds)}</td>
              <td className="max-w-xs py-3 pr-4 text-muted">
                <span className="line-clamp-2">{c.summary ?? (c.ended_at ? "-" : "Still active or not ended")}</span>
              </td>
              <td className="py-3">
                <Link href={`/admin/conversations/${c.id}`} className="font-medium text-link underline">
                  View<span className="sr-only"> conversation from {formatDateTime(c.created_at)}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
