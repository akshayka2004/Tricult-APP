"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Failure, Loading, Pager, PageHeader } from "@/components/ui";
import { api, query } from "@/lib/api";

interface Entry {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  summary: string;
  createdAt: string;
}

export default function Audit() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const log = useQuery({
    queryKey: ["audit", search, page],
    queryFn: () =>
      api<{ items: Entry[]; total: number; pageSize: number }>(
        `admin/audit${query({ q: search, page, pageSize: 50 })}`,
      ),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHeader title="Audit log" />
      <input
        className="input mb-3 max-w-sm"
        type="search"
        placeholder="Search person, action or item"
        aria-label="Search the audit log"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      {log.isPending && <Loading />}
      {log.isError && <Failure error={log.error} retry={() => log.refetch()} />}
      {log.data && (
        <>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  {["When", "Who", "Action", "Details"].map((h) => (
                    <th key={h} className="p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {log.data.items.map((e) => (
                  <tr key={e.id} className="border-b border-line align-top last:border-0">
                    <td className="p-3 whitespace-nowrap">
                      {new Date(e.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3">{e.actorEmail}</td>
                    <td className="p-3">
                      {e.action} · {e.targetType}
                    </td>
                    <td className="p-3">{e.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager
            page={page}
            pageSize={log.data.pageSize}
            total={log.data.total}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}
