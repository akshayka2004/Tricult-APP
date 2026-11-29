"use client";

import { useQuery } from "@tanstack/react-query";
import { type ContentBundle, formatDateTime, labelFor } from "@tricult/shared";
import { Failure, Loading, Notice, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { useWorkspace } from "@/lib/hooks";

function Block({
  title,
  items,
}: {
  title: string;
  items: Array<{ id: string; name: string; detail: string; mediaId?: string | null }>;
  media?: ContentBundle["media"];
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl">
        {title} ({items.length})
      </h2>
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.id} className="card p-3">
            <strong>{i.name}</strong>
            <p className="line-clamp-3 text-sm text-muted">{i.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The edition as it would look if every draft and item in review were published. */
export default function Preview() {
  const { event } = useWorkspace();
  const preview = useQuery({
    queryKey: ["preview", event?.id],
    queryFn: () => api<ContentBundle>(`admin/events/${event!.id}/preview`),
    enabled: !!event,
    staleTime: 0,
  });
  if (!event) return <Notice tone="warning">Create an event first.</Notice>;
  if (preview.isPending) return <Loading />;
  if (preview.isError) return <Failure error={preview.error} retry={() => preview.refetch()} />;
  const b = preview.data;
  const hero = b.event.heroMediaId ? b.media[b.event.heroMediaId] : null;

  return (
    <>
      <PageHeader title="Preview" />
      <Notice tone="warning">
        Includes drafts and items awaiting review. Attendees see only published items.
      </Notice>
      <div className="mx-auto mt-4 max-w-sm space-y-4 rounded-3xl border-4 border-ink bg-cream p-3">
        <div className="rounded-2xl bg-purple p-4 text-white">
          <p className="font-display text-4xl uppercase">{b.event.name}</p>
          <p className="text-acid">{b.event.tagline}</p>
          <p className="text-sm">
            {b.event.startAt
              ? formatDateTime(b.event.startAt, b.event.timezone)
              : "Dates to be announced"}
            {" · "}
            {b.event.venueName ?? "Venue to be announced"}
          </p>
          {hero && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero.url} alt={hero.altText} className="mt-2 rounded-lg" />
          )}
        </div>
        <Block
          title="Announcements"
          items={b.announcements.map((a) => ({ id: a.id, name: a.title, detail: a.body }))}
        />
        <Block
          title="Culture zones"
          items={b.cultures.map((c) => ({ id: c.id, name: c.name, detail: c.shortDescription }))}
        />
        <Block
          title="Programme"
          items={b.activities.map((a) => ({
            id: a.id,
            name: a.title,
            detail: `${formatDateTime(a.startAt, b.event.timezone)} · ${labelFor(a.category)}`,
          }))}
        />
        <Block
          title="Stalls and businesses"
          items={b.businesses.map((x) => ({
            id: x.id,
            name: x.name,
            detail: `${labelFor(x.type)} · ${x.category}`,
          }))}
        />
        <Block
          title="Facilities and locations"
          items={b.mapPoints.map((p) => ({ id: p.id, name: p.name, detail: labelFor(p.category) }))}
        />
        <Block
          title="Information"
          items={b.infoPages.map((p) => ({ id: p.id, name: p.title, detail: p.body }))}
        />
        <Block
          title="FAQs"
          items={b.faqs.map((f) => ({ id: f.id, name: f.question, detail: f.answer }))}
        />
      </div>
    </>
  );
}
