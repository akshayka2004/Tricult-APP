"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  type AdminRecord,
  CONTENT_STATUSES,
  formatDateTime,
  isResourceKey,
  labelFor,
  type Paginated,
  type ResourceKey,
  RESOURCES,
} from "@tricult/shared";
import Link from "next/link";
import { notFound, useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  DemoBadge,
  Failure,
  Loading,
  Notice,
  Pager,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { api, query } from "@/lib/api";
import { useCan, useOptions, useWorkspace } from "@/lib/hooks";

const TYPE_TITLE: Record<string, string> = {
  VENDOR: "Vendors",
  EXHIBITOR: "Exhibitors",
  FOOD: "Food stalls",
};

function List({ resource }: { resource: ResourceKey }) {
  const def = RESOURCES[resource];
  const { event } = useWorkspace();
  const can = useCan();
  const params = useSearchParams();
  const type = resource === "businesses" ? params.get("type") : null;
  const businessId = def.viaBusiness ? params.get("businessId") : null;
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search, status, filter, type, businessId]);

  // The first choice field besides the listing type becomes a filter.
  const filterField = def.fields.find(
    (f) => f.type === "enum" && f.name !== "type" && def.filterFields.includes(f.name),
  );
  const usesBusiness = def.columns.includes("businessId");
  const businesses = useOptions("businesses", usesBusiness);

  const list = useQuery({
    queryKey: ["content", resource, event?.id, search, status, filter, page, type, businessId],
    queryFn: () =>
      api<Paginated<AdminRecord>>(
        `admin/content/${resource}${query({
          eventId: event?.id,
          q: search,
          status,
          page,
          type,
          businessId,
          ...(filterField ? { [filterField.name]: filter } : {}),
        })}`,
      ),
    enabled: !!event,
    placeholderData: keepPreviousData,
  });
  const conflicts = useQuery({
    queryKey: ["conflicts", event?.id],
    queryFn: () =>
      api<Array<{ id: string; title: string; clashesWith: Array<{ id: string; title: string }> }>>(
        `admin/programme/conflicts${query({ eventId: event?.id })}`,
      ),
    enabled: !!event && resource === "activities",
  });

  if (!event) return <Notice tone="warning">Create an event first.</Notice>;

  const cell = (row: AdminRecord, name: string) => {
    const value = row[name];
    if (value === null || value === undefined || value === "") return "—";
    if (name === "businessId") {
      return String(businesses.data?.find((b) => b.id === value)?.name ?? "…");
    }
    const field = def.fields.find((f) => f.name === name)!;
    if (field.type === "datetime") return formatDateTime(value as string, event.timezone);
    if (field.type === "enum") return labelFor(value as string);
    if (field.type === "boolean") return value ? "Yes" : "No";
    return String(value);
  };
  const clash = new Map(conflicts.data?.map((c) => [c.id, c.clashesWith.map((x) => x.title)]));
  const title = (type && TYPE_TITLE[type]) || def.label;
  const newHref = `/content/${resource}/new${query({ type, businessId })}`;

  return (
    <>
      <PageHeader title={title}>
        {can(resource, "write") && (
          <Link href={newHref} className="btn btn-primary">
            New {def.singular}
          </Link>
        )}
      </PageHeader>
      <div className="mb-3 flex flex-wrap gap-2">
        <input
          className="input max-w-xs"
          type="search"
          placeholder="Search"
          aria-label={`Search ${title}`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input w-auto"
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All except archived</option>
          {CONTENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {labelFor(s)}
            </option>
          ))}
        </select>
        {filterField && (
          <select
            className="input w-auto"
            aria-label={filterField.label}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">{filterField.label}: any</option>
            {filterField.options!.map((o) => (
              <option key={o} value={o}>
                {labelFor(o)}
              </option>
            ))}
          </select>
        )}
        {businessId && (
          <Link className="link self-center" href={`/content/${resource}`}>
            Showing one business. Show all
          </Link>
        )}
      </div>
      {clash.size > 0 && (
        <div className="mb-3">
          <Notice tone="warning">
            {clash.size} activities overlap another in the same location. They are marked below.
          </Notice>
        </div>
      )}
      {list.isPending && <Loading />}
      {list.isError && <Failure error={list.error} retry={() => list.refetch()} />}
      {list.data && (
        <>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="p-3">
                    {def.fields.find((f) => f.name === def.titleField)!.label}
                  </th>
                  {def.columns.map((c) => (
                    <th key={c} className="p-3">
                      {def.fields.find((f) => f.name === c)!.label}
                    </th>
                  ))}
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((row) => (
                  <tr key={row.id} className="border-b border-line last:border-0">
                    <td className="p-3">
                      <Link className="link" href={`/content/${resource}/${row.id}`}>
                        {String(row[def.titleField])}
                      </Link>{" "}
                      {row.isDemo && <DemoBadge />}
                      {clash.has(row.id) && (
                        <p className="font-bold text-danger">
                          Overlaps with {clash.get(row.id)!.join(", ")}
                        </p>
                      )}
                    </td>
                    {def.columns.map((c) => (
                      <td key={c} className="p-3">
                        {cell(row, c)}
                      </td>
                    ))}
                    <td className="p-3">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.data.items.length && <p className="p-4 text-muted">Nothing to show.</p>}
          </div>
          <Pager
            page={page}
            pageSize={list.data.pageSize}
            total={list.data.total}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

export default function ContentList() {
  const { resource } = useParams<{ resource: string }>();
  if (!isResourceKey(resource)) notFound();
  return (
    <Suspense fallback={<Loading />}>
      <List key={resource} resource={resource} />
    </Suspense>
  );
}
