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

The app finds the API on the computer serving it. Set `EXPO_PUBLIC_API_URL` to override. These
phone steps have not been tried on a physical device yet.

## Android emulator

Needs the Android SDK and a JDK that the build supports: it was built with JDK 21 (the one bundled
with Android Studio); JDK 25 has not been tried.

1. Start an emulator, the database, `pnpm dev:api` and `pnpm dev:mobile`.
2. Forward the two ports to the emulator (`adb` is in the Android SDK's `platform-tools` folder;
   add it to `PATH` or use the full path):

```powershell
adb reverse tcp:8081 tcp:8081
adb reverse tcp:4000 tcp:4000
```

3. From `apps/mobile`, build and install:

```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"; npx expo run:android --no-bundler
```

Notes:

- The first build downloads Gradle and native dependencies and takes well over ten minutes. It
  left about 20 GB less free space on the system drive here (build and emulator together).
- If the Gradle download times out, raise `networkTimeout` in
  `android/gradle/wrapper/gradle-wrapper.properties`.
- Windows path-length errors are handled by `plugins/withShortNativePaths.js`; native build files
  go to `.local/cxx`.
- `expo run:android` rewrites the `android` and `ios` scripts in `package.json`; discard that
  change.
- The generated `android/` folder is not committed.
- The build checked here was `gradlew app:assembleDebug` in `android/` followed by
  `adb install`; `expo run:android` wraps those steps but its first run stopped at the download
  timeout.

## Checking that changes reach the app

With the API running, publish a test announcement, watch it appear in the app within half a minute,
then archive it:

```powershell
node scripts/e2e-sync.mjs publish
```

```powershell
node scripts/e2e-sync.mjs archive
```

## Tests

| Command                              | Covers                                                 |
| ------------------------------------ | ------------------------------------------------------ |
| `pnpm --filter @tricult/shared test` | Time zones, overlaps, schemas, permissions             |
| `pnpm --filter @tricult/api test`    | API and database, on `tricult_test` (emptied each run) |
| `pnpm --filter @tricult/mobile test` | Programme, reminders, colour contrast                  |
| `pnpm --filter @tricult/admin test`  | Form conversion                                        |

Run `pnpm build:shared` after changing `packages/shared`.
