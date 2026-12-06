"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatShortDate } from "@/lib/format";
import type { AdminStats } from "@/lib/adminTypes";

const AXIS = { fontSize: 12, fill: "var(--muted)" };
const TOOLTIP = {
  contentStyle: {
    background: "var(--card)",
    border: "1px solid var(--line)",
    borderRadius: 10,
    color: "var(--fg)",
  },
};

/** The chart is for looking at; the hidden table is the text version for screen readers. */
export function ConversationsPerDayChart({ days }: { days: AdminStats["conversations_per_day"] }) {
  const data = days.map((d) => ({ label: formatShortDate(d.date), count: d.count }));
  return (
    <figure>
      <figcaption className="sr-only">
        <p>Conversations per day over the last 7 days.</p>
        <table>
          <thead>
            <tr><th scope="col">Day</th><th scope="col">Conversations</th></tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}><td>{d.label}</td><td>{d.count}</td></tr>
            ))}
          </tbody>
        </table>
      </figcaption>
      <div aria-hidden="true" className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={AXIS} stroke="var(--line)" />
            <YAxis allowDecimals={false} tick={AXIS} stroke="var(--line)" />
            <Tooltip {...TOOLTIP} />
            <Line type="monotone" dataKey="count" name="Conversations" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function TopTopicsChart({ topics }: { topics: AdminStats["top_topics"] }) {
  const data = topics.map((t) => ({ topic: t.topic, count: t.count }));
  return (
    <figure>
      <figcaption className="sr-only">
        <p>Most common conversation topics.</p>
        <table>
          <thead>
            <tr><th scope="col">Topic</th><th scope="col">Conversations</th></tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.topic}><td>{d.topic}</td><td>{d.count}</td></tr>
            ))}
          </tbody>
        </table>
      </figcaption>
      <div aria-hidden="true" className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="topic" tick={AXIS} stroke="var(--line)" />
            <YAxis allowDecimals={false} tick={AXIS} stroke="var(--line)" />
            <Tooltip {...TOOLTIP} cursor={{ fill: "var(--card-alt)" }} />
            <Bar dataKey="count" name="Conversations" fill="var(--secondary)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
