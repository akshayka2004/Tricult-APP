/** Forwards dashboard requests to the API, adding the token from the cookie. */
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { API_URL, sameOrigin, SESSION_COOKIE } from "@/lib/session";

const ALLOWED = /^(admin\/[\w\-/]+|auth\/(me|password))$/;
const MAX_BODY = 11 * 1024 * 1024;

async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const path = (await context.params).path.join("/");
  if (!ALLOWED.test(path)) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (request.method !== "GET" && !sameOrigin(request)) {
    return NextResponse.json({ message: "Refused" }, { status: 403 });
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "Sign in to continue" }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) {
    return NextResponse.json({ message: "The file is too large" }, { status: 413 });
  }
  const type = request.headers.get("content-type");
  try {
    const response = await fetch(`${API_URL}/v1/${path}${request.nextUrl.search}`, {
      method: request.method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(type ? { "content-type": type } : {}),
      },
      body: request.method === "GET" ? undefined : await request.arrayBuffer(),
      cache: "no-store",
    });
    return new NextResponse(response.status === 204 ? null : await response.arrayBuffer(), {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return NextResponse.json({ message: "The API cannot be reached." }, { status: 502 });
  }
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST };
