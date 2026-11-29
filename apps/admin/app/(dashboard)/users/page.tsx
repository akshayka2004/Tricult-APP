"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { labelFor, PASSWORD_MIN, type Role, ROLES } from "@tricult/shared";
import { type FormEvent, useState } from "react";
import { Failure, Loading, Notice, PageHeader } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { useCan, useWorkspace } from "@/lib/hooks";

interface User {
  id: string;
  email: string;
  name: string;
  roles: Role[];
  active: boolean;
  lastLoginAt: string | null;
}

const problem = (error: Error) =>
  error instanceof RequestError && error.details.length
    ? error.details.map((d) => `${d.field}: ${d.message}`).join("; ")
    : error.message;

function Roles({ value, onChange }: { value: Role[]; onChange: (roles: Role[]) => void }) {
  return (
    <fieldset className="flex flex-wrap gap-4">
      <legend className="text-sm font-bold">Roles</legend>
      {ROLES.map((role) => (
        <label key={role} className="flex min-h-10 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-purple"
            checked={value.includes(role)}
            onChange={(e) =>
              onChange(e.target.checked ? [...value, role] : value.filter((r) => r !== role))
            }
          />
          {labelFor(role)}
        </label>
      ))}
    </fieldset>
  );
}

function Person({ user, local }: { user: User; local: boolean }) {
  const client = useQueryClient();
  const { user: me } = useWorkspace();
  const can = useCan();
  const [roles, setRoles] = useState(user.roles);
  const [password, setPassword] = useState("");
  const update = useMutation({
    mutationFn: (body: object) => api(`admin/users/${user.id}`, { method: "PATCH", body }),
    onSuccess: () => {
      setPassword("");
      client.invalidateQueries({ queryKey: ["users"] });
    },
  });
  const dirty = roles.join() !== user.roles.join();
  return (
    <li className="card space-y-3">
      <p>
        <strong>{user.name}</strong> · {user.email}
        {!user.active && (
          <span className="ml-2 rounded-full bg-ink px-2 text-xs text-white">Disabled</span>
        )}
        <br />
        <span className="text-sm text-muted">
          {user.lastLoginAt
            ? `Last sign-in ${new Date(user.lastLoginAt).toLocaleString()}`
            : "Never signed in"}
        </span>
      </p>
      {can("users", "write") && (
        <>
          <Roles value={roles} onChange={setRoles} />
          <div className="flex flex-wrap items-end gap-2">
            {dirty && (
              <button className="btn btn-primary" onClick={() => update.mutate({ roles })}>
                Save roles
              </button>
            )}
            {user.id !== me.id && (
              <button className="btn" onClick={() => update.mutate({ active: !user.active })}>
                {user.active ? "Disable account" : "Enable account"}
              </button>
            )}
            {local && (
              <>
                <input
                  className="input w-64"
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password"
                  aria-label={`New password for ${user.name}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  className="btn"
                  disabled={password.length < PASSWORD_MIN}
                  onClick={() => update.mutate({ password })}
                >
                  Set password
                </button>
              </>
            )}
          </div>
        </>
      )}
      {update.isError && <Notice>{problem(update.error)}</Notice>}
      {update.isSuccess && (
        <Notice tone="success">Saved. They must sign in again if access changed.</Notice>
      )}
    </li>
  );
}

export default function Users() {
  const client = useQueryClient();
  const can = useCan();
  const users = useQuery({
    queryKey: ["users"],
    queryFn: () => api<{ items: User[]; authMode: "local" | "supabase" }>("admin/users"),
  });
  const [roles, setRoles] = useState<Role[]>(["CONTENT_MANAGER"]);
  const create = useMutation({
    mutationFn: (body: object) => api("admin/users", { method: "POST", body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["users"] }),
  });

  if (users.isPending) return <Loading />;
  if (users.isError) return <Failure error={users.error} retry={() => users.refetch()} />;
  const local = users.data.authMode === "local";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    create.mutate(
      {
        name: form.get("name"),
        email: form.get("email"),
        roles,
        ...(local ? { password: form.get("password") } : {}),
      },
      { onSuccess: () => element.reset() },
    );
  };

  return (
    <>
      <PageHeader title="People and roles" />
      {can("users", "write") && (
        <form onSubmit={submit} method="post" className="card mb-4 grid gap-3 sm:grid-cols-2">
          <h2 className="text-xl sm:col-span-2">Add a person</h2>
          <label className="text-sm font-bold">
            Name
            <input className="input" name="name" required />
          </label>
          <label className="text-sm font-bold">
            Email
            <input className="input" name="email" type="email" required />
          </label>
          {local ? (
            <label className="text-sm font-bold">
              Starting password (at least {PASSWORD_MIN} characters)
              <input
                className="input"
                name="password"
                type="password"
                autoComplete="new-password"
                required
              />
            </label>
          ) : (
            <p className="text-sm text-muted sm:col-span-2">
              Invite the same email address in Supabase Auth so they can set a password.
            </p>
          )}
          <div className="sm:col-span-2">
            <Roles value={roles} onChange={setRoles} />
          </div>
          {create.isError && (
            <div className="sm:col-span-2">
              <Notice>{problem(create.error)}</Notice>
            </div>
          )}
          <button
            className="btn btn-primary justify-self-start"
            disabled={create.isPending || !roles.length}
          >
            Add person
          </button>
        </form>
      )}
      <ul className="space-y-3">
        {users.data.items.map((u) => (
          <Person key={u.id + u.roles.join() + u.active} user={u} local={local} />
        ))}
      </ul>
    </>
  );
}
