# Deployment

Nothing is deployed. Publishing anything needs the project owner's approval.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests: install, formatting,
typecheck, tests against a temporary database, dashboard build and the app's web bundle. It does
not build the Android or iOS apps and deploys nothing.

## API

Any Node 22 host with HTTPS (for example a container service). Variables:
[Environment](ENVIRONMENT_SETUP.md).

```
pnpm install --frozen-lockfile
pnpm build:shared
pnpm --filter @tricult/api build
pnpm db:migrate
pnpm --filter @tricult/api start
```

First administrator (once): set `ADMIN_EMAIL` and `ADMIN_NAME`, run
`pnpm --filter @tricult/api admin:create`, then invite the same email in Supabase Auth.
Do not run the demonstration seed in production (it refuses).

Health check: `GET /health`. Logs are JSON in deployed environments. Run one instance, or add a
shared rate-limit store first.

## Dashboard

Next.js on any Node host or Vercel, with `API_INTERNAL_URL`. Serve over HTTPS (cookies are
marked secure).

```
pnpm build:shared
pnpm --filter @tricult/admin build
pnpm --filter @tricult/admin start
```

## App

From `apps/mobile`, with an Expo account (`npx eas-cli login`, then `npx eas-cli init` once):

| Goal                   | Command                                                            |
| ---------------------- | ------------------------------------------------------------------ |
| Development build      | `npx eas-cli build --profile development --platform android`       |
| iOS simulator build    | `npx eas-cli build --profile development-simulator --platform ios` |
| Test APK               | `npx eas-cli build --profile preview --platform android`           |
| Play Store bundle      | `npx eas-cli build --profile production --platform android`        |
| TestFlight / App Store | `npx eas-cli build --profile production --platform ios`            |

EAS manages signing credentials; never put keys in the repository. Keep the same signing account
for every future release.

## Test APK to share by hand

A release-mode Android package with built-in demonstration content; no server or account needed.

```powershell
node scripts/make-demo-content.mjs
```

Then, from `apps/mobile`, in PowerShell (run each line on its own):

```powershell
$env:APP_VARIANT="preview"; $env:EXPO_PUBLIC_DEMO_CONTENT="true"; $env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
```

```powershell
npx expo prebuild --platform android --clean
```

```powershell
cd android; ./gradlew app:assembleRelease "-PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64"
```

The file is `android/app/build/outputs/apk/release/app-release.apk`. It is signed with the
public Android debug key: fine for testing among people you trust, never for a store or public
download. Friends must allow installing from the app they open the file with. It installs beside
a store version because its identifier ends in `.preview`.

## Before the event

Load test the bundle endpoint, set up crash reporting (not yet included; choose a provider),
uptime alerts and database backups.
