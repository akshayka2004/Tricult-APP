/** Role permissions. The API enforces them; the dashboard only uses them to hide controls. */
import type { Role } from "./enums";
import { RESOURCE_KEYS, type ResourceKey } from "./resources";

/** "review" covers publishing, unpublishing and archiving. "delete" removes permanently. */
export const ACTIONS = ["read", "write", "review", "delete"] as const;
export type Action = (typeof ACTIONS)[number];

export type Subject = ResourceKey | "events" | "media" | "users" | "analytics" | "audit";
export type Permission = `${Subject}:${Action}`;

const grant = (subjects: readonly Subject[], actions: readonly Action[]): Permission[] =>
  subjects.flatMap((s) => actions.map((a) => `${s}:${a}` as Permission));

const EVERY_SUBJECT: readonly Subject[] = [
  ...RESOURCE_KEYS,
  "events",
  "media",
  "users",
  "analytics",
  "audit",
];

const EDITORIAL: readonly ResourceKey[] = [
  "cultures",
  "activities",
  "map-points",
  "announcements",
  "faqs",
  "info-pages",
];
const COMMERCIAL: readonly ResourceKey[] = ["businesses", "products", "offers"];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  SUPER_ADMIN: new Set(grant(EVERY_SUBJECT, ACTIONS)),
  OPERATIONS_ADMIN: new Set([
    ...grant([...RESOURCE_KEYS, "media"], ACTIONS),
    ...grant(["events"], ["read", "write", "review"]),
    ...grant(["analytics", "audit"], ["read"]),
  ]),
  CONTENT_MANAGER: new Set([
    ...grant(EDITORIAL, ["read", "write", "review"]),
    ...grant(COMMERCIAL, ["read"]),
    ...grant(["media"], ["read", "write"]),
    ...grant(["events", "analytics"], ["read"]),
  ]),
  CONTENT_MODERATOR: new Set([
    ...grant(COMMERCIAL, ["read", "write", "review"]),
    ...grant(["media"], ["read", "write"]),
    ...grant(["events", "map-points"], ["read"]),
  ]),
};

export function can(roles: readonly Role[], subject: Subject, action: Action): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role]?.has(`${subject}:${action}`));
}
