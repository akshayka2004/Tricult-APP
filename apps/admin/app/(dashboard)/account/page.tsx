"use client";

import { useMutation } from "@tanstack/react-query";
import { PASSWORD_MIN } from "@tricult/shared";
import { type FormEvent } from "react";
import { Notice, PageHeader } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { useWorkspace } from "@/lib/hooks";

export default function Account() {
  const { user } = useWorkspace();
  const change = useMutation({
    mutationFn: (body: object) => api("auth/password", { method: "POST", body }),
    onSuccess: () => setTimeout(() => window.location.assign("/login"), 1500),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    change.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };
  return (
    <>
      <PageHeader title="My account" />
      <p className="mb-4">
        {user.name} · {user.email}
      </p>
      <form onSubmit={submit} method="post" className="card max-w-md space-y-3">
        <h2 className="text-xl">Change password</h2>
        <label className="block text-sm font-bold">
          Current password
          <input
            className="input"
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            required
          />
        </label>
        <label className="block text-sm font-bold">
          New password (at least {PASSWORD_MIN} characters)
          <input
            className="input"
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            required
          />
        </label>
        {change.isError && (
          <Notice>
            {change.error.message}
            {change.error instanceof RequestError &&
              change.error.details.map((d) => <div key={d.field}>{d.message}</div>)}
          </Notice>
        )}
        {change.isSuccess && <Notice tone="success">Password changed. Sign in again.</Notice>}
        <button className="btn btn-primary" disabled={change.isPending}>
          Change password
        </button>
      </form>
    </>
  );
}
