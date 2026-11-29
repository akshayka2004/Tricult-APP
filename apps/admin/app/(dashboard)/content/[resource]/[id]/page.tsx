"use client";

import { type AdminRecord, isResourceKey, MAP_RELEASED, RESOURCES } from "@tricult/shared";
import Link from "next/link";
import { notFound, useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ItemEditor } from "@/components/ItemEditor";
import { Loading, Notice } from "@/components/ui";
import { query } from "@/lib/api";
import { useWorkspace } from "@/lib/hooks";

/** Values a new item starts with, taken from the link that opened it. */
const PREFILL = ["type", "businessId", "positionX", "positionY"];

function Edit() {
  const { resource, id } = useParams<{ resource: string; id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { event } = useWorkspace();
  if (!isResourceKey(resource)) notFound();
  if (!event) return <Notice tone="warning">Create an event first.</Notice>;
  const def = RESOURCES[resource];
  const initial = {
    // With the map off these fields are hidden, so a new location gets a neutral position.
    ...(!MAP_RELEASED && resource === "map-points" ? { positionX: 50, positionY: 50 } : {}),
    ...Object.fromEntries(PREFILL.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : []))),
  };
  const type = params.get("type");
  const back = `/content/${resource}${query({ type })}`;

  return (
    <ItemEditor
      key={id}
      collection={`admin/content/${resource}`}
      subject={resource}
      fields={def.fields}
      singular={def.singular}
      titleField={def.titleField}
      timeZone={event.timezone}
      id={id === "new" ? undefined : id}
      initial={initial}
      createQuery={query({ eventId: event.id })}
      backHref={back}
      onCreated={(r: AdminRecord) => router.replace(`/content/${resource}/${r.id}`)}
      onDeleted={() => router.push(back)}
      extra={(record) =>
        resource === "businesses" ? (
          <div className="card mt-4 flex flex-wrap gap-3">
            <Link className="btn" href={`/content/products?businessId=${record.id}`}>
              {record.type === "FOOD" ? "Menu items" : "Products"}
            </Link>
            <Link className="btn" href={`/content/products/new?businessId=${record.id}`}>
              Add {record.type === "FOOD" ? "a menu item" : "a product"}
            </Link>
            <Link className="btn" href={`/content/offers?businessId=${record.id}`}>
              Offers
            </Link>
            <Link className="btn" href={`/content/offers/new?businessId=${record.id}`}>
              Add an offer
            </Link>
          </div>
        ) : null
      }
    />
  );
}

export default function ContentItem() {
  return (
    <Suspense fallback={<Loading />}>
      <Edit />
    </Suspense>
  );
}
