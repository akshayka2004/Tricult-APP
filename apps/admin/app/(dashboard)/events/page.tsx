"use client";

import Link from "next/link";
import { DemoBadge, PageHeader, StatusBadge } from "@/components/ui";
import { useCan, useWorkspace } from "@/lib/hooks";

export default function Events() {
  const { events } = useWorkspace();
  const can = useCan();
  return (
    <>
      <PageHeader title="Event editions">
        {can("events", "write") && (
          <Link href="/events/new" className="btn btn-primary">
            New edition
          </Link>
        )}
      </PageHeader>
      <ul className="space-y-3">
        {events.map((e) => (
          <li key={e.id} className="card flex flex-wrap items-center gap-3">
            <Link className="link mr-auto text-lg" href={`/events/${e.id}`}>
              {e.name} · {e.edition}
            </Link>
            {e.isCurrent && (
              <span className="rounded-full bg-orange px-2.5 py-0.5 text-xs font-bold">
                Shown in app
              </span>
            )}
            {e.isDemo && <DemoBadge />}
            <StatusBadge status={e.status} />
          </li>
        ))}
      </ul>
    </>
  );
}
