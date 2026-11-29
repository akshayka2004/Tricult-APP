"use client";

import { useQuery } from "@tanstack/react-query";
import { formatDateTime, labelFor } from "@tricult/shared";
import Link from "next/link";
import { Failure, Loading, Notice, PageHeader } from "@/components/ui";
import { api, query } from "@/lib/api";
import { useWorkspace } from "@/lib/hooks";

interface Data {
  counts: Record<string, number>;
  awaitingReview: Array<{ resource: string; id: string; title: string }>;
  recentActivity: Array<{
    id: string;
    actorEmail: string;
    action: string;
    summary: string;
    createdAt: string;
  }> | null;
  engagement: Array<{ type: string; count: number }> | null;
}

const COUNTS = [
  ["activities", "Activities", "/content/activities"],
  ["cultures", "Culture zones", "/content/cultures"],
  ["vendors", "Vendors", "/content/businesses?type=VENDOR"],
  ["exhibitors", "Exhibitors", "/content/businesses?type=EXHIBITOR"],
  ["food", "Food stalls", "/content/businesses?type=FOOD"],
  ["announcements", "Published announcements", "/content/announcements"],
] as const;

export default function Overview() {
  const { event } = useWorkspace();
  const overview = useQuery({
    queryKey: ["overview", event?.id],
    queryFn: () => api<Data>(`admin/overview${query({ eventId: event?.id })}`),
    enabled: !!event,
  });
  if (!event) {
    return (
      <Notice tone="warning">
        No event exists yet.{" "}
        <Link className="link" href="/events/new">
          Create the first one
        </Link>
        .
      </Notice>
    );
  }
  if (overview.isPending) return <Loading />;
  if (overview.isError) return <Failure error={overview.error} retry={() => overview.refetch()} />;
  const data = overview.data;

  return (
    <>
      <PageHeader title="Overview">
        <Link href="/preview" className="btn">
          Preview content
        </Link>
      </PageHeader>
      {(event.status !== "PUBLISHED" || !event.isCurrent) && (
        <div className="mb-4">
          <Notice tone="warning">
            This edition is not shown in the app.{" "}
            <Link className="link" href={`/events/${event.id}`}>
              Publish it and choose “Show in app”
            </Link>
            .
          </Notice>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {COUNTS.map(([key, label, href]) => (
          <li key={key}>
            <Link href={href} className="card block hover:border-purple">
              <span className="font-display block text-4xl">{data.counts[key]}</span>
              <span className="text-sm">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="card mt-4">
        <h2 className="mb-2 text-xl">Awaiting approval ({data.awaitingReview.length})</h2>
        {data.awaitingReview.length === 0 && <p className="text-muted">Nothing is waiting.</p>}
        <ul className="divide-y divide-line">
          {data.awaitingReview.map((r) => (
            <li key={r.id} className="py-2">
              <Link className="link" href={`/content/${r.resource}/${r.id}`}>
                {r.title}
              </Link>
              <span className="text-sm text-muted">
                {" "}
                · {labelFor(r.resource.toUpperCase().replace("-", "_"))}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {data.engagement && (
          <section className="card">
            <h2 className="mb-2 text-xl">Engagement, 30 days</h2>
            {data.engagement.length === 0 && (
              <p className="text-muted">No activity recorded yet.</p>
            )}
            <dl className="divide-y divide-line">
              {data.engagement.map((e) => (
                <div key={e.type} className="flex justify-between py-1">
                  <dt>{labelFor(e.type.toUpperCase())}</dt>
                  <dd className="font-bold">{e.count}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {data.recentActivity && (
          <section className="card">
            <h2 className="mb-2 text-xl">Recent activity</h2>
            <ul className="divide-y divide-line">
              {data.recentActivity.map((a) => (
                <li key={a.id} className="py-1.5 text-sm">
                  <strong>{a.summary}</strong>
                  <br />
                  <span className="text-muted">
                    {a.action} · {a.actorEmail} · {formatDateTime(a.createdAt, event.timezone)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
