import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { API_URL, sameOrigin, secureCookies, SESSION_COOKIE } from "@/lib/session";

const unreachable = () =>
  NextResponse.json({ message: "The API cannot be reached." }, { status: 502 });

/** Sign in. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ message: "Refused" }, { status: 403 });
  let response: Response;
  try {
    response = await fetch(`${API_URL}/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await request.text(),
      cache: "no-store",
    });
  } catch {
    return unreachable();
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) return NextResponse.json(body, { status: response.status });
  (await cookies()).set(SESSION_COOKIE, body.token, {
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookies(),
    path: "/",
    expires: new Date(body.expiresAt),
  });
  return NextResponse.json({ user: body.user });
}

/** Sign out everywhere. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ message: "Refused" }, { status: 403 });
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await fetch(`${API_URL}/v1/auth/logout`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }).catch(() => {});
  }
  store.delete(SESSION_COOKIE);
  return new NextResponse(null, { status: 204 });
}
