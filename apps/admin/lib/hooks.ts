"use client";

import { useQuery } from "@tanstack/react-query";
import type { AdminRecord, Paginated, ResourceKey } from "@tricult/shared";
import { createContext, useContext } from "react";
import type { SessionUser, Action, Subject } from "@tricult/shared";
import { can } from "@tricult/shared";
import { api, query } from "./api";

export interface EventRecord extends AdminRecord {
  name: string;
  edition: string;
  timezone: string;
  isCurrent: boolean;
  mapMediaId: string | null;
  enabledModules: string[];
}

export interface Workspace {
  user: SessionUser;
  events: EventRecord[];
  /** The edition being edited. Null until one exists. */
  event: EventRecord | null;
  selectEvent: (id: string) => void;
}

export const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Used outside the dashboard layout");
  return value;
}

export function useCan() {
  const { user } = useWorkspace();
  return (subject: Subject, action: Action) => can(user.roles, subject, action);
}

/** Every item of a resource, for pickers. */
export function useOptions(resource: ResourceKey, enabled = true) {
  const { event } = useWorkspace();
  return useQuery({
    queryKey: ["content", resource, "options", event?.id],
    queryFn: () =>
      api<Paginated<AdminRecord>>(
        `admin/content/${resource}${query({ eventId: event?.id, pageSize: 200 })}`,
      ),
    enabled: enabled && !!event,
    select: (page) => page.items,
  });
}

export interface Media extends Record<string, unknown> {
  id: string;
  url: string;
  altText: string;
  rightsOwner: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export function useMedia(search = "", page = 1) {
  return useQuery({
    queryKey: ["media", search, page],
    queryFn: () => api<Paginated<Media>>(`admin/media${query({ q: search, page, pageSize: 60 })}`),
  });
}
