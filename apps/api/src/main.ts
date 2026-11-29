import { createApp } from "./app";
import { CONFIG, type Config } from "./config";

async function main() {
  const app = await createApp();
  const { API_PORT } = app.get<Config>(CONFIG);
  await app.listen(API_PORT, "0.0.0.0");
  console.log(`API listening on port ${API_PORT}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
