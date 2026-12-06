"use client";

import Link from "next/link";
import { CalendarCheck, Clock, MessagesSquare, Percent } from "lucide-react";
import { ConversationsTable } from "@/components/admin/ConversationsTable";
import { ConversationsPerDayChart, TopTopicsChart } from "@/components/admin/Charts";
import { QueryError } from "@/components/admin/QueryError";
import { StatTile } from "@/components/admin/StatTile";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { getConversations, getStats } from "@/lib/adminApi";
import { formatDuration } from "@/lib/format";

export default function DashboardPage() {
  const stats = useAdminQuery("stats", getStats);
  const recent = useAdminQuery("recent", () => getConversations({ limit: 5, offset: 0 }));

  const data = stats.data;
  const bookingRate =
    data && data.total_conversations > 0
      ? `${Math.round((data.booked / data.total_conversations) * 100)}%`
      : "-";
  const hasDays = data?.conversations_per_day.some((d) => d.count > 0) ?? false;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold text-fg">Dashboard</h1>

      {stats.error && <QueryError error={stats.error} onRetry={stats.reload} />}

      <section aria-label="Key numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Conversations"
          value={String(data?.total_conversations ?? 0)}
          hint={data ? `${data.active} still active` : undefined}
          icon={<MessagesSquare className="size-5" strokeWidth={1.75} />}
          loading={stats.loading}
        />
        <StatTile
          label="Appointments booked"
          value={String(data?.appointments_booked ?? 0)}
          icon={<CalendarCheck className="size-5" strokeWidth={1.75} />}
          loading={stats.loading}
        />
        <StatTile
          label="Average duration"
          value={formatDuration(data?.average_duration_seconds)}
          hint="Ended conversations"
          icon={<Clock className="size-5" strokeWidth={1.75} />}
          loading={stats.loading}
        />
        <StatTile
          label="Booking rate"
          value={bookingRate}
          hint="Booked of all conversations"
          icon={<Percent className="size-5" strokeWidth={1.75} />}
          loading={stats.loading}
        />
      </section>

      <section aria-label="Charts" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Conversations per day">
          {stats.loading ? (
            <Skeleton className="h-64 w-full" />
          ) : data && hasDays ? (
            <ConversationsPerDayChart days={data.conversations_per_day} />
          ) : (
            !stats.error && (
              <EmptyState title="No conversations this week" description="They will show up here after someone uses the demo." />
            )
          )}
        </Card>
        <Card title="Top topics">
          {stats.loading ? (
            <Skeleton className="h-64 w-full" />
          ) : data && data.top_topics.length > 0 ? (
            <TopTopicsChart topics={data.top_topics} />
          ) : (
            !stats.error && (
              <EmptyState title="No topics yet" description="Topics are saved when a conversation ends." />
            )
          )}
        </Card>
      </section>

      <Card
        title="Recent conversations"
        action={
          <Link href="/admin/conversations" className="text-sm font-medium text-link underline">
            View all
          </Link>
        }
      >
        {recent.loading && (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}
        {recent.error && <QueryError error={recent.error} onRetry={recent.reload} />}
        {recent.data && recent.data.items.length === 0 && (
          <EmptyState title="No conversations yet" description="Try the voice demo to create one." />
        )}
        {recent.data && recent.data.items.length > 0 && <ConversationsTable items={recent.data.items} />}
      </Card>
    </div>
  );
}
