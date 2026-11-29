// Local development database: a Postgres cluster owned by this project, kept in .local/.
// Uses installed Postgres binaries; a Postgres service already on the machine is not touched.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const envFile = join(root, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const dataDir = join(root, ".local", "pgdata");
const logFile = join(root, ".local", "postgres.log");
const url = new URL(process.env.DATABASE_URL || "postgresql://tricult@127.0.0.1:54329/tricult");
const port = url.port || "54329";

function binDir() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const base = "C:\\Program Files\\PostgreSQL";
  if (process.platform === "win32" && existsSync(base)) {
    const newest = readdirSync(base).sort((a, b) => Number(b) - Number(a))[0];
    if (newest) return join(base, newest, "bin");
  }
  return "";
}

function run(tool, args, options = {}) {
  const bin = binDir();
  const command = bin ? join(bin, tool) : tool;
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.error) {
    console.error(`Could not run ${tool}. Install PostgreSQL 15+ or set PG_BIN.`);
    process.exit(1);
  }
  return result.status;
}

const running = () => run("pg_ctl", ["-D", dataDir, "status"], { stdio: "ignore" }) === 0;

const command = process.argv[2];
if (command === "start") {
  const password = process.env.LOCAL_DB_PASSWORD;
  if (!password) {
    console.error("LOCAL_DB_PASSWORD is not set. Run: pnpm setup:env");
    process.exit(1);
  }
  if (!existsSync(join(dataDir, "PG_VERSION"))) {
    mkdirSync(join(root, ".local"), { recursive: true });
    const pwFile = join(root, ".local", "pw");
    writeFileSync(pwFile, password, { mode: 0o600 });
    const status = run("initdb", [
      "-D",
      dataDir,
      "-U",
      "tricult",
      "--pwfile",
      pwFile,
      "--auth=scram-sha-256",
      "--encoding=UTF8",
      "--locale=C",
    ]);
    rmSync(pwFile, { force: true });
    if (status !== 0) process.exit(status ?? 1);
  }
  if (!running()) {
    const options = `-p ${port} -c listen_addresses=127.0.0.1`;
    // stdio is ignored so the server does not hold the terminal open.
    const status = run("pg_ctl", ["-D", dataDir, "-l", logFile, "-o", options, "-w", "start"], {
      stdio: "ignore",
    });
    if (status !== 0) {
      console.error(`Postgres did not start. See ${logFile}`);
      process.exit(1);
    }
  }
  const env = { ...process.env, PGPASSWORD: password };
  const connect = ["-h", "127.0.0.1", "-p", port, "-U", "tricult"];
  for (const name of ["tricult", "tricult_test"]) {
    // Fails harmlessly when the database already exists.
    run("createdb", [...connect, name], { env, stdio: "ignore" });
  }
  console.log(`Database ready on 127.0.0.1:${port}`);
} else if (command === "stop") {
  if (existsSync(dataDir) && running()) run("pg_ctl", ["-D", dataDir, "-w", "stop"]);
  console.log("Database stopped.");
} else {
  console.error("Usage: node scripts/db.mjs start|stop");
  process.exit(1);
}
