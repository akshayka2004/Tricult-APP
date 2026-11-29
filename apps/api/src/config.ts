import { resolve } from "node:path";
import { z } from "zod";

const flag = (fallback: boolean) =>
  z
    .enum(["true", "false"])
    .default(fallback ? "true" : "false")
    .transform((v) => v === "true");

/** Empty variables in .env count as unset. */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

const schema = z
  .object({
    APP_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
    API_PORT: z.coerce.number().int().default(4000),
    PUBLIC_API_URL: z.string().url().default("http://localhost:4000"),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    AUTH_MODE: z.enum(["local", "supabase"]).default("local"),
    AUTH_JWT_SECRET: optional,
    SUPABASE_URL: optional,
    SUPABASE_ANON_KEY: optional,
    REQUIRE_ADMIN_MFA: flag(true),
    STORAGE_DRIVER: z.enum(["local", "supabase"]).default("local"),
    SUPABASE_SERVICE_ROLE_KEY: optional,
    SUPABASE_STORAGE_BUCKET: z.string().default("media"),
    UPLOAD_DIR: optional,
    /** Requests per minute per network address. A venue's visitors can share one address. */
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().default(3000),
    LOGIN_LIMIT_PER_MINUTE: z.coerce.number().int().default(10),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  })
  .superRefine((env, ctx) => {
    const need = (key: keyof typeof env, why: string) => {
      if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: why });
    };
    if (env.AUTH_MODE === "local" && (env.AUTH_JWT_SECRET?.length ?? 0) < 32) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_JWT_SECRET"],
        message: "Needs at least 32 characters in local sign-in mode",
      });
    }
    if (env.AUTH_MODE === "supabase") {
      need("SUPABASE_URL", "Required for Supabase sign-in");
      need("SUPABASE_ANON_KEY", "Required for Supabase sign-in");
    }
    if (env.STORAGE_DRIVER === "supabase") {
      need("SUPABASE_URL", "Required for Supabase storage");
      need("SUPABASE_SERVICE_ROLE_KEY", "Required for Supabase storage");
    }
    if (env.APP_ENV === "production" || env.APP_ENV === "staging") {
      if (env.AUTH_MODE !== "supabase") {
        ctx.addIssue({
          code: "custom",
          path: ["AUTH_MODE"],
          message: "Deployed environments must use managed (supabase) sign-in",
        });
      }
      if (!env.PUBLIC_API_URL.startsWith("https://")) {
        ctx.addIssue({ code: "custom", path: ["PUBLIC_API_URL"], message: "Must use HTTPS" });
      }
    }
  });

export type Config = z.infer<typeof schema> & { uploadDir: string; corsOrigins: string[] };

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid configuration:\n${lines.join("\n")}`);
  }
  return {
    ...parsed.data,
    uploadDir: resolve(parsed.data.UPLOAD_DIR ?? resolve(__dirname, "../../../uploads")),
    corsOrigins: parsed.data.CORS_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  };
}

export const CONFIG = Symbol("CONFIG");
