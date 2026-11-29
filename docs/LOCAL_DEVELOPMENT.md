# Local development

Follow the steps in the [README](../README.md).

## Database

`pnpm db:start` runs a Postgres cluster that belongs to this project (`.local/pgdata`, port
54329, password in `.env`). It uses installed Postgres programs and leaves any existing Postgres
service alone. Set `PG_BIN` if the programs are not on the path (found automatically in
`C:\Program Files\PostgreSQL` on Windows). `pnpm db:stop` stops it.

`pnpm db:seed` adds the demonstration event only when the database has no event. Set
`SEED_START_IN_DAYS=0` to make the sample event start today.

## A real phone

1. Phone and computer on the same network.
2. In `.env`, set `PUBLIC_API_URL=http://<computer-address>:4000`; restart the API.
3. `pnpm dev:mobile`, then open the QR code with a development build (or Expo Go for a quick
   look; reminders need a development build on Android).

The app finds the API on the computer serving it. Set `EXPO_PUBLIC_API_URL` to override.
Android emulator: the default `10.0.2.2:4000` works.

## Tests

| Command                              | Covers                                                 |
| ------------------------------------ | ------------------------------------------------------ |
| `pnpm --filter @tricult/shared test` | Time zones, overlaps, schemas, permissions             |
| `pnpm --filter @tricult/api test`    | API and database, on `tricult_test` (emptied each run) |
| `pnpm --filter @tricult/mobile test` | Programme, reminders, colour contrast                  |
| `pnpm --filter @tricult/admin test`  | Form conversion                                        |

Run `pnpm build:shared` after changing `packages/shared`.
