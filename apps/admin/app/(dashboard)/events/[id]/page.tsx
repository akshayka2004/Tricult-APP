"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EVENT_FIELDS, EVENT_MODULES } from "@tricult/shared";
import { useParams, useRouter } from "next/navigation";
import { ItemEditor } from "@/components/ItemEditor";
import { Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { useCan, useWorkspace } from "@/lib/hooks";

export default function EventEdit() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const can = useCan();
  const { events, selectEvent } = useWorkspace();
  const existing = events.find((e) => e.id === id);
  const show = useMutation({
    mutationFn: () => api(`admin/events/${id}/current`, { method: "POST" }),
    onSuccess: () => client.invalidateQueries(),
  });

  return (
    <ItemEditor
      key={id}
      collection="admin/events"
      subject="events"
      fields={EVENT_FIELDS}
      singular="edition"
      titleField="name"
      // Event times are entered in the event's own zone.
      timeZone={existing?.timezone ?? "Asia/Kolkata"}
      id={id === "new" ? undefined : id}
      initial={{ name: "TRICULT", timezone: "Asia/Kolkata", enabledModules: [...EVENT_MODULES] }}
      backHref="/events"
      onCreated={(r) => {
        selectEvent(r.id);
        router.replace(`/events/${r.id}`);
      }}
      extra={(record) => (
        <div className="card mt-4 space-y-2">
          {record.isCurrent ? (
            <p className="font-bold">The mobile app shows this edition.</p>
          ) : (
            <>
              <p>The mobile app shows a different edition.</p>
              {can("events", "review") && (
                <button
                  className="btn btn-dark"
                  disabled={record.status !== "PUBLISHED" || show.isPending}
                  onClick={() => show.mutate()}
                >
                  Show this edition in the app
                </button>
              )}
              {record.status !== "PUBLISHED" && (
                <p className="text-sm text-muted">Publish the edition first.</p>
              )}
            </>
          )}
          {show.isError && <Notice>{show.error.message}</Notice>}
        </div>
      )}
    />
  );
}
