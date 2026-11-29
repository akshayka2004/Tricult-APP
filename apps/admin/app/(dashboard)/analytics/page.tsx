"use client";

import { useQuery } from "@tanstack/react-query";
import { formatDayKey, labelFor } from "@tricult/shared";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Failure, Loading, Notice, PageHeader } from "@/components/ui";
import { api, query } from "@/lib/api";
import { useWorkspace } from "@/lib/hooks";

interface Data {
  totals: Array<{ type: string; count: number }>;
  daily: Array<{ day: string; count: number }>;
  top: Array<{ type: string; targetId: string; name: string; count: number }>;
  searches: Array<{ query: string; count: number }>;
}

const label = (type: string) => labelFor(type.toUpperCase());

const GROUPS = [
  ["vendor_view", "Most viewed vendors"],
  ["exhibitor_view", "Most viewed exhibitors"],
  ["food_view", "Most viewed food stalls"],
  ["culture_view", "Most viewed culture zones"],
  ["activity_view", "Most viewed activities"],
  ["offer_view", "Most seen offers"],
  ["favourite_add", "Most saved"],
  ["map_point_select", "Most chosen map locations"],
] as const;

function Table({ title, rows }: { title: string; rows: Array<[string, number]> }) {
  return (
    <section className="card">
      <h2 className="mb-2 text-lg">{title}</h2>
      {!rows.length && <p className="text-muted">No data yet.</p>}
      <table className="w-full text-sm">
        <tbody>
          {rows.slice(0, 10).map(([name, count]) => (
            <tr key={name} className="border-b border-line last:border-0">
              <th scope="row" className="py-1 text-left font-normal">
                {name}
              </th>
              <td className="py-1 text-right font-bold">{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function Analytics() {
  const { event } = useWorkspace();
  const [days, setDays] = useState(30);
  const data = useQuery({
    queryKey: ["analytics", event?.id, days],
    queryFn: () => api<Data>(`admin/analytics${query({ eventId: event?.id, days })}`),
    enabled: !!event,
  });
  const feedback = useQuery({
    queryKey: ["feedback", event?.id],
    queryFn: () =>
      api<{
        items: Array<{ id: string; message: string; rating: number | null; createdAt: string }>;
      }>(`admin/feedback${query({ eventId: event?.id, pageSize: 50 })}`),
    enabled: !!event,
  });
  if (!event) return <Notice tone="warning">Create an event first.</Notice>;
  if (data.isPending) return <Loading />;
  if (data.isError) return <Failure error={data.error} retry={() => data.refetch()} />;
  const { totals, daily, top, searches } = data.data;

  return (
    <>
      <PageHeader title="Analytics">
        <select
          className="input w-auto"
          aria-label="Period"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          {[7, 30, 90, 365].map((d) => (
            <option key={d} value={d}>
              Last {d} days
            </option>
          ))}
        </select>
      </PageHeader>
      <p className="mb-4 text-sm text-muted">
        Anonymous counts from attendees who allow them. They count actions, not people.
      </p>
      <section className="card mb-4">
        <h2 className="mb-2 text-lg">Actions per day</h2>
        {daily.length ? (
          <div
            className="h-64"
            role="img"
            aria-label={daily.map((d) => `${formatDayKey(d.day)}: ${d.count}`).join(", ")}
          >
            <ResponsiveContainer>
              <BarChart data={daily.map((d) => ({ ...d, label: formatDayKey(d.day) }))}>
                <CartesianGrid vertical={false} stroke="#e0d2b6" />
                <XAxis dataKey="label" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Actions"
                  fill="#5b1fbf"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-muted">No activity recorded in this period.</p>
        )}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Table title="Totals" rows={totals.map((t) => [label(t.type), t.count])} />
        <Table title="Searches" rows={searches.map((s) => [s.query, s.count])} />
        {GROUPS.map(([type, title]) => {
          const rows = top.filter((t) => t.type === type);
          return rows.length ? (
            <Table key={type} title={title} rows={rows.map((r) => [r.name, r.count])} />
          ) : null;
        })}
      </div>
      <section className="card mt-4">
        <h2 className="mb-2 text-lg">Attendee feedback</h2>
        {!feedback.data?.items.length && <p className="text-muted">No feedback yet.</p>}
        <ul className="divide-y divide-line">
          {feedback.data?.items.map((f) => (
            <li key={f.id} className="py-2">
              <p className="whitespace-pre-wrap">{f.message}</p>
              <p className="text-sm text-muted">
                {f.rating ? `${f.rating} of 5 · ` : ""}
                {new Date(f.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
