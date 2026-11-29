# Project structure

```
apps/
  mobile/            Expo app
    app/             Screens (Expo Router). (tabs) holds the five sections; detail screens in
                     "(home,discover,map,plan,more)" are shared so each tab keeps its own stack
    components/      Reusable interface pieces
    features/        Plain logic with tests (programme, reminders, map geometry)
    services/        API, content cache, analytics, storage, notifications
    stores/          Zustand stores saved on the device
    constants/ utils/ hooks/ assets/
    plugins/         Expo config plugins (Windows native build paths)
  admin/             Next.js dashboard
    app/             Pages, plus api/ routes that hold the session cookie and forward to the API
    components/ lib/
  api/               NestJS API
    src/auth/        Sign-in, guard, roles
    src/modules/     public, content, admin, media, bundle, storage
    src/database/    Prisma client, seed, admin creation
    src/common/      Validation, errors, audit
    prisma/          Schema and migrations
    test/            Integration tests against a real database
packages/
  shared/            Data model: enums, field definitions, contracts, permissions, time, schedule
scripts/             Local database, environment file, artwork generation, publish check
.github/workflows/   Continuous integration
docs/
```

The brief suggested separate `shared-types`, `shared-utils` and `configuration` packages. One
package covers the first two without extra build steps; there was nothing to put in the third.
