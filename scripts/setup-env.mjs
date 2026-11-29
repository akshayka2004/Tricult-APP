// Writes a local .env with random secrets. Never overwrites an existing file.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const target = fileURLToPath(new URL(".env", root));

if (existsSync(target)) {
  console.log(".env already exists; left unchanged.");
} else {
  const secret = (bytes) => randomBytes(bytes).toString("base64url");
  const dbPassword = secret(18);
  const template = readFileSync(new URL(".env.example", root), "utf8");
  const values = {
    DATABASE_URL: `postgresql://tricult:${dbPassword}@127.0.0.1:54329/tricult`,
    LOCAL_DB_PASSWORD: dbPassword,
    AUTH_JWT_SECRET: secret(48),
    SEED_ADMIN_PASSWORD: secret(15),
  };
  const filled = template.replace(/^([A-Z0-9_]+)=.*$/gm, (line, key) =>
    key in values ? `${key}=${values[key]}` : line,
  );
  writeFileSync(target, filled, { mode: 0o600 });
  console.log("Created .env with random local secrets.");
}
