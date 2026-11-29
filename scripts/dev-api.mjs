// API development loop: compile on change and restart the server.
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../apps/api", import.meta.url));
const options = { cwd, stdio: "inherit", shell: process.platform === "win32" };

const first = spawnSync("pnpm", ["run", "build"], options);
if (first.status !== 0) process.exit(first.status ?? 1);

const children = [
  spawn(
    "pnpm",
    ["exec", "tsc", "-p", "tsconfig.json", "--watch", "--preserveWatchOutput"],
    options,
  ),
  spawn("node", ["--watch", "--env-file-if-exists=../../.env", "dist/main.js"], options),
];
const stop = () => children.forEach((c) => c.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
