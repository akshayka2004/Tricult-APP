"use client";

import { type FormEvent, useState } from "react";
import { Notice } from "@/components/ui";

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
        ...(form.get("code") ? { code: form.get("code") } : {}),
      }),
    }).catch(() => null);
    if (response?.ok) {
      window.location.assign("/");
      return;
    }
    const body = await response?.json().catch(() => null);
    const message = body?.message ?? "Sign-in failed. Check the connection.";
    if (/authenticator/i.test(message)) setNeedsCode(true);
    setError(message);
    setBusy(false);
  };

  return (
    <main className="grid min-h-screen place-items-center bg-purple p-4">
      <form onSubmit={submit} method="post" className="card w-full max-w-sm space-y-4">
        <h1 className="text-4xl">TRICULT</h1>
        <p className="text-muted">Organiser sign-in</p>
        <label className="block">
          <span className="text-sm font-bold">Email</span>
          <input className="input" type="email" name="email" autoComplete="username" required />
        </label>
        <label className="block">
          <span className="text-sm font-bold">Password</span>
          <input
            className="input"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        {needsCode && (
          <label className="block">
            <span className="text-sm font-bold">Authenticator code</span>
            <input className="input" name="code" inputMode="numeric" autoComplete="one-time-code" />
          </label>
        )}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
