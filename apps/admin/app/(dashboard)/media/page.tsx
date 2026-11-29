"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { UploadForm } from "@/components/MediaPicker";
import { ConfirmButton, Failure, Loading, Notice, Pager, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { type Media, useCan, useMedia } from "@/lib/hooks";

function Asset({ media }: { media: Media }) {
  const can = useCan();
  const client = useQueryClient();
  const [altText, setAlt] = useState(media.altText);
  const [rightsOwner, setRights] = useState(media.rightsOwner);
  const refresh = () => client.invalidateQueries({ queryKey: ["media"] });
  const save = useMutation({
    mutationFn: () =>
      api(`admin/media/${media.id}`, { method: "PATCH", body: { altText, rightsOwner } }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: () => api(`admin/media/${media.id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
  const dirty = altText !== media.altText || rightsOwner !== media.rightsOwner;
  return (
    <li className="card space-y-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={media.url}
        alt={media.altText}
        loading="lazy"
        className="h-36 w-full rounded-lg bg-line object-contain"
      />
      <p className="text-xs text-muted">
        {media.width} × {media.height} · {Math.ceil(media.sizeBytes / 1024)} KB
      </p>
      <label className="block text-sm">
        Description
        <input
          className="input"
          value={altText}
          disabled={!can("media", "write")}
          onChange={(e) => setAlt(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        Rights owner
        <input
          className="input"
          value={rightsOwner}
          disabled={!can("media", "write")}
          onChange={(e) => setRights(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {dirty && (
          <button
            className="btn btn-primary"
            disabled={save.isPending}
            onClick={() => save.mutate()}
          >
            Save
          </button>
        )}
        {can("media", "delete") && (
          <ConfirmButton
            label="Delete"
            question="Delete this image?"
            onConfirm={() => remove.mutate()}
          />
        )}
      </div>
      {(save.error || remove.error) && <Notice>{(save.error ?? remove.error)!.message}</Notice>}
    </li>
  );
}

export default function MediaLibrary() {
  const can = useCan();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const media = useMedia(search, page);
  return (
    <>
      <PageHeader title="Media library" />
      {can("media", "write") && <UploadForm />}
      <input
        className="input my-4 max-w-sm"
        type="search"
        placeholder="Search description or rights owner"
        aria-label="Search images"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      {media.isPending && <Loading />}
      {media.isError && <Failure error={media.error} retry={() => media.refetch()} />}
      {media.data && (
        <>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
            {media.data.items.map((m) => (
              <Asset key={m.id} media={m} />
            ))}
          </ul>
          <Pager
            page={page}
            pageSize={media.data.pageSize}
            total={media.data.total}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}
