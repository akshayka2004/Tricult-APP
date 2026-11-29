"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type AdminRecord, labelFor, MAP_RELEASED } from "@tricult/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { StatusActions } from "@/components/StatusActions";
import { Failure, Loading, Notice, PageHeader, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useCan, useMedia, useOptions, useWorkspace } from "@/lib/hooks";

interface Spot {
  x: number;
  y: number;
}

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10;

export default function MapRoute() {
  if (MAP_RELEASED) return <MapEditor />;
  return <Notice tone="warning">The venue map is switched off in this release.</Notice>;
}

function MapEditor() {
  const { event } = useWorkspace();
  const can = useCan();
  const router = useRouter();
  const client = useQueryClient();
  const points = useOptions("map-points");
  const media = useMedia();
  const surface = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  /** Positions moved but not yet saved. */
  const [moved, setMoved] = useState<Record<string, Spot>>({});
  const dragging = useRef<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      for (const [id, spot] of Object.entries(moved)) {
        await api(`admin/content/map-points/${id}`, {
          method: "PATCH",
          body: { positionX: spot.x, positionY: spot.y },
        });
        setMoved((m) => {
          const rest = { ...m };
          delete rest[id];
          return rest;
        });
      }
      await client.invalidateQueries();
    },
  });

  if (!event) return <Notice tone="warning">Create an event first.</Notice>;
  if (points.isPending || media.isPending) return <Loading />;
  if (points.isError) return <Failure error={points.error} retry={() => points.refetch()} />;

  const map = media.data?.items.find((m) => m.id === event.mapMediaId);
  const writable = can("map-points", "write");
  const position = (p: AdminRecord): Spot =>
    moved[p.id] ?? { x: Number(p.positionX), y: Number(p.positionY) };
  const at = (e: { clientX: number; clientY: number }): Spot => {
    const box = surface.current!.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - box.left) / box.width) * 100),
      y: clamp(((e.clientY - box.top) / box.height) * 100),
    };
  };
  // Published markers can only be moved by someone allowed to publish.
  const movable = (p: AdminRecord) =>
    writable && (p.status !== "PUBLISHED" || can("map-points", "review"));

  const drag = (e: PointerEvent) => {
    const id = dragging.current;
    if (id) setMoved((m) => ({ ...m, [id]: at(e) }));
  };
  const nudge = (p: AdminRecord) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 5 : 0.5;
    const delta: Record<string, Spot> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    const d = delta[e.key];
    if (!d || !movable(p)) return;
    e.preventDefault();
    const from = position(p);
    setMoved((m) => ({ ...m, [p.id]: { x: clamp(from.x + d.x), y: clamp(from.y + d.y) } }));
  };

  const current = points.data.find((p) => p.id === selected);
  const pending = Object.keys(moved).length;

  return (
    <>
      <PageHeader title="Venue map">
        {writable && map && (
          <button className="btn" aria-pressed={adding} onClick={() => setAdding(!adding)}>
            {adding ? "Cancel adding" : "Add location on map"}
          </button>
        )}
        <Link className="btn" href="/content/map-points">
          List of locations
        </Link>
      </PageHeader>
      {!map ? (
        <Notice tone="warning">
          No venue map image yet.{" "}
          <Link className="link" href={`/events/${event.id}`}>
            Upload one in the event settings
          </Link>
          .
        </Notice>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">
            {adding
              ? "Click the map where the new location is."
              : "Drag a marker, or select it and use the arrow keys (hold Shift for bigger steps)."}
          </p>
          {pending > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <button
                className="btn btn-primary"
                disabled={save.isPending}
                onClick={() => save.mutate()}
              >
                Save {pending} moved marker{pending === 1 ? "" : "s"}
              </button>
              <button className="btn" onClick={() => setMoved({})}>
                Undo moves
              </button>
              {save.isError && <Notice>{save.error.message}</Notice>}
            </div>
          )}
          <div
            ref={surface}
            className={`relative touch-none select-none overflow-hidden rounded-xl border-2 border-ink ${adding ? "cursor-crosshair" : ""}`}
            onPointerMove={drag}
            onPointerUp={() => (dragging.current = null)}
            onPointerLeave={() => (dragging.current = null)}
            onClick={(e) => {
              if (!adding) return;
              const spot = at(e);
              router.push(`/content/map-points/new?positionX=${spot.x}&positionY=${spot.y}`);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={map.url} alt={map.altText} className="block w-full" draggable={false} />
            {points.data.map((p) => {
              const spot = position(p);
              const active = p.id === selected;
              return (
                <button
                  key={p.id}
                  type="button"
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  className={`absolute size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white shadow ${
                    p.status === "PUBLISHED" ? "bg-purple" : "bg-muted"
                  } ${active ? "z-10 ring-4 ring-orange" : ""} ${adding ? "pointer-events-none" : ""}`}
                  aria-label={`${p.name}, ${spot.x}% across, ${spot.y}% down`}
                  aria-pressed={active}
                  title={String(p.name)}
                  onClick={() => setSelected(p.id)}
                  onKeyDown={nudge(p)}
                  onPointerDown={() => {
                    setSelected(p.id);
                    if (movable(p)) dragging.current = p.id;
                  }}
                />
              );
            })}
          </div>
          <p className="mt-2 text-sm text-muted">Purple markers are published; grey are not.</p>
        </>
      )}
      {current && (
        <section className="card mt-4 space-y-3" aria-live="polite">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl">{String(current.name)}</h2>
            <StatusBadge status={current.status} />
            <span className="text-sm text-muted">
              {labelFor(String(current.category))} · {position(current).x}%, {position(current).y}%
            </span>
            <Link className="link ml-auto" href={`/content/map-points/${current.id}`}>
              Edit details
            </Link>
          </div>
          <StatusActions
            path={`admin/content/map-points/${current.id}`}
            subject="map-points"
            status={current.status}
          />
        </section>
      )}
    </>
  );
}
