"use client";

import { useQuery } from "@tanstack/react-query";
import { can, labelFor, MAP_RELEASED, type SessionUser, type Subject } from "@tricult/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { type EventRecord, WorkspaceContext } from "@/lib/hooks";
import { Failure, Loading } from "./ui";

const NAV: Array<{ href: string; label: string; subject?: Subject }> = [
  { href: "/", label: "Overview" },
  { href: "/events", label: "Event", subject: "events" },
  { href: "/content/cultures", label: "Cultures", subject: "cultures" },
  { href: "/content/activities", label: "Programme", subject: "activities" },
  ...(MAP_RELEASED ? [{ href: "/map", label: "Venue map", subject: "map-points" as const }] : []),
  { href: "/content/businesses?type=VENDOR", label: "Vendors", subject: "businesses" },
  { href: "/content/businesses?type=EXHIBITOR", label: "Exhibitors", subject: "businesses" },
  { href: "/content/businesses?type=FOOD", label: "Food stalls", subject: "businesses" },
  { href: "/content/products", label: "Products and menus", subject: "products" },
  { href: "/content/offers", label: "Offers", subject: "offers" },
  { href: "/content/map-points", label: "Facilities and locations", subject: "map-points" },
  { href: "/content/announcements", label: "Announcements", subject: "announcements" },
  { href: "/content/faqs", label: "FAQs", subject: "faqs" },
  { href: "/content/info-pages", label: "Event information", subject: "info-pages" },
  { href: "/media", label: "Media library", subject: "media" },
  { href: "/analytics", label: "Analytics", subject: "analytics" },
  { href: "/users", label: "People and roles", subject: "users" },
  { href: "/audit", label: "Audit log", subject: "audit" },
  { href: "/account", label: "My account" },
];

const EVENT_KEY = "tricult.event";

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [type, setType] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => setChosen(localStorage.getItem(EVENT_KEY)), []);
  useEffect(() => {
    setMenu(false);
    setType(new URLSearchParams(window.location.search).get("type") ?? "");
  });

  const me = useQuery({ queryKey: ["me"], queryFn: () => api<SessionUser>("auth/me") });
  const events = useQuery({
    queryKey: ["events"],
    queryFn: () => api<{ items: EventRecord[] }>("admin/events"),
    enabled: !!me.data && can(me.data.roles, "events", "read"),
  });

  if (me.isError) return <Failure error={me.error} retry={() => me.refetch()} />;
  if (events.isError) return <Failure error={events.error} retry={() => events.refetch()} />;
  if (!me.data || !events.data) return <Loading />;

  const user = me.data;
  const list = events.data.items;
  const event = list.find((e) => e.id === chosen) ?? list[0] ?? null;
  const selectEvent = (id: string) => {
    localStorage.setItem(EVENT_KEY, id);
    setChosen(id);
  };
  const signOut = async () => {
    await fetch("/api/session", { method: "DELETE" });
    window.location.assign("/login");
  };

  return (
    <WorkspaceContext.Provider value={{ user, events: list, event, selectEvent }}>
      <a href="#main" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
        <aside className="bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-2 p-4">
            <span className="font-display text-2xl tracking-wide">TRICULT</span>
            <button
              className="btn text-ink lg:hidden"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              Menu
            </button>
          </div>
          <div aria-hidden className="flex h-1.5">
            {["bg-orange", "bg-pink", "bg-acid", "bg-cobalt", "bg-lime"].map((c) => (
              <span key={c} className={`flex-1 ${c}`} />
            ))}
          </div>
          <nav aria-label="Sections" className={`${menu ? "block" : "hidden"} p-2 lg:block`}>
            {NAV.filter((n) => !n.subject || can(user.roles, n.subject, "read")).map((n) => {
              const [path, search] = n.href.split("?");
              const active =
                (path === "/" ? pathname === "/" : pathname.startsWith(path!)) &&
                (!search || search === `type=${type}`);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-lg px-3 py-2 ${active ? "bg-acid font-bold text-ink" : "hover:bg-white/10"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-paper px-4 py-3">
            <label className="mr-auto flex max-w-full min-w-0 items-center gap-2 text-sm font-bold">
              Editing
              <select
                className="input w-auto min-w-0 shrink"
                value={event?.id ?? ""}
                onChange={(e) => selectEvent(e.target.value)}
              >
                {!list.length && <option value="">No event yet</option>}
                {list.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} · {e.edition}
                    {e.isCurrent ? " (in the app)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-sm">
              {user.name} · {user.roles.map(labelFor).join(", ")}
            </span>
            <button className="btn" onClick={signOut}>
              Sign out
            </button>
          </div>
          <main id="main" className="mx-auto max-w-5xl p-4 pb-16" key={event?.id}>
            {children}
          </main>
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}
