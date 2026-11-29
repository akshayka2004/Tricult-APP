// Prepares an empty test database and starts the compiled API on a free port.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const apiDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const envFile = resolve(apiDir, "../../.env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const url = new URL(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);
if (!process.env.TEST_DATABASE_URL) url.pathname = "/tricult_test";
// The database is emptied before every run, so refuse anything that is not clearly a test one.
if (!url.pathname.endsWith("_test")) {
  throw new Error("The test database name must end in _test");
}

export const ADMIN = { email: "root@test.local", password: "correct-horse-battery-1" };

export async function startApi() {
  const uploadDir = await mkdtemp(join(tmpdir(), "tricult-test-"));
  Object.assign(process.env, {
    APP_ENV: "test",
    DATABASE_URL: url.toString(),
    DIRECT_DATABASE_URL: url.toString(),
    AUTH_MODE: "local",
    AUTH_JWT_SECRET: "test-secret-test-secret-test-secret-123",
    STORAGE_DRIVER: "local",
    UPLOAD_DIR: uploadDir,
    PUBLIC_API_URL: "http://localhost:4999",
    LOGIN_LIMIT_PER_MINUTE: "1000",
    RATE_LIMIT_PER_MINUTE: "100000",
  });

  const { createPrisma } = await import("../dist/database/prisma.js");
  const reset = createPrisma(url.toString());
  await reset.$executeRawUnsafe("DROP SCHEMA IF EXISTS public CASCADE");
  await reset.$executeRawUnsafe("CREATE SCHEMA public");
  await reset.$disconnect();
  execSync("pnpm exec prisma migrate deploy", { cwd: apiDir, stdio: "pipe", env: process.env });

  const db = createPrisma(url.toString());
  const { seed, seedAdmin } = await import("../dist/database/seed.js");
  const { Storage } = await import("../dist/modules/storage.js");
  const { loadConfig } = await import("../dist/config.js");
  await seed(db, new Storage(loadConfig()));
  await seedAdmin(db, ADMIN.email, ADMIN.password);

  const { createApp } = await import("../dist/app.js");
  const app = await createApp({ quiet: true });
  await app.listen(0, "127.0.0.1");
  const base = await app.getUrl();

  /** Small HTTP client returning status, headers and parsed body. */
  async function call(method, path, { token, body, headers = {} } = {}) {
    const form = body instanceof FormData;
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(body && !form ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? (form || typeof body === "string" ? body : JSON.stringify(body)) : undefined,
    });
    const text = await response.text();
    let data = text;
    try {
      data = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    return { status: response.status, headers: response.headers, body: data };
  }

  const login = async (email, password) => {
    const result = await call("POST", "/v1/auth/login", { body: { email, password } });
    if (result.status !== 200) throw new Error(`Sign-in failed: ${JSON.stringify(result.body)}`);
    return result.body.token;
  };

  return {
    app,
    base,
    db,
    call,
    login,
    uploadDir,
    async close() {
      await app.close();
      await db.$disconnect();
      await rm(uploadDir, { recursive: true, force: true });
    },
  };
}
