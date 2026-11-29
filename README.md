# TRICULT event platform

Mobile app, organiser dashboard and API for the TRICULT multi-cultural event. One data model
(`packages/shared`) drives all three: what the organiser publishes appears in the app within about
half a minute, with no app update.

| Part                | Path              | Stack                           |
| ------------------- | ----------------- | ------------------------------- |
| Attendee app        | `apps/mobile`     | Expo SDK 58, Expo Router        |
| Organiser dashboard | `apps/admin`      | Next.js 16, Tailwind 4          |
| API                 | `apps/api`        | NestJS 11, Prisma 7, PostgreSQL |
| Shared data model   | `packages/shared` | zod, TypeScript                 |

## Run locally

Needs Node 22.12+, pnpm 10 and PostgreSQL 15+ binaries.

```
pnpm install
pnpm setup:env
pnpm db:start
pnpm build:shared
pnpm db:migrate
pnpm db:seed
```

Then, each in its own terminal:

```
pnpm dev:api
pnpm dev:admin
pnpm dev:mobile
```

| Address                    | Shows                                                                            |
| -------------------------- | -------------------------------------------------------------------------------- |
| http://localhost:3000      | Dashboard. Sign in with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `.env` |
| http://localhost:4000/docs | API documentation                                                                |
| http://localhost:8081      | App in a browser (press `w` in the Expo terminal)                                |

Seed content is demonstration content and is labelled as such everywhere.

## Check

```
pnpm format:check
pnpm typecheck
pnpm test
```

To run the app on an Android emulator, see
[Local development](docs/LOCAL_DEVELOPMENT.md#android-emulator). Current state and limits are in
the [test report](docs/TEST_REPORT.md). Nothing is deployed or in a store yet.

## Documentation

- [Project structure](docs/PROJECT_STRUCTURE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE_SCHEMA.md)
- [API](docs/API_DOCUMENTATION.md)
- [Environment](docs/ENVIRONMENT_SETUP.md)
- [Local development](docs/LOCAL_DEVELOPMENT.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Store submission](docs/STORE_SUBMISSION_CHECKLIST.md)
- [Release notes](docs/RELEASE_NOTES.md)
- [Test report](docs/TEST_REPORT.md)
