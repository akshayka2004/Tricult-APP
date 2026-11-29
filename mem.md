# TRICULT APP: working memory

Things to remember across sessions. Read before working. Update when the user adds a rule, makes
a decision, or the project state changes.

Last updated: 2026-11-29

## Standing rules from the user

1. **Stay in this repository.** Work only inside `D:\Projects\Tricult-APP`. Do not cross over to
   any other folder or repository (including `D:\Projects\tricult`, the website) without asking
   first and getting explicit permission.
2. **Separate project.** This application is its own project, not part of the website repository.
3. **Build together.** Backend, CMS and mobile application are developed together, using the same
   data model.
4. **Organiser changes flow through.** When the organiser changes a schedule, vendor, location or
   announcement, it reflects in the mobile application automatically.
5. **Keep the identity.** Retain the distinctive, vibrant TRICULT visual identity across the
   application.
6. **Readability first.** Interface stays clean and highly readable. Cultural artwork makes the
   experience distinctive and must not interfere with navigation.
7. **Keep this file updated** with whatever has to be remembered.

## Rules from the master prompt (received 2026-11-29)

- Build, do not just plan: Expo mobile app, NestJS API, Next.js dashboard, Postgres (Supabase),
  Prisma. Expo Router, TanStack Query, Zustand, EAS.
- Bottom tabs: Home, Discover, Map, My Plan, More.
- V1.0: modules M01 to M10. No ticketing, payments, social, tournaments, rewards or tracking;
  future features stay hidden. No dead buttons, no placeholder screens that look finished.
- Guests never forced to log in. Favourites local. Offline cache for essential content.
- Nothing event-specific hardcoded. Seed data marked as demonstration. Never invent dates,
  venue, publisher, legal URLs, dietary or allergen claims.
- Server-side RBAC (V1.0: Super Admin, Event Operations Admin, Content Manager), audit log.
- No secrets in source or chat. No destructive actions or store publishing without explicit
  approval. Bundle identifier stays provisional until publisher confirms.
- Report at each milestone: implemented, functional, tested, known issues, dependencies, commands.
- Never call a feature complete without verifying it.

## Identity reference

Noted from the website before rule 1 was given:

- Concept: "One bag. Many cultures. One celebration."
- Palette: orange `#FF5A14` (primary actions), purple `#5B1FBF` (trim, night backgrounds), pink
  `#FF2E86` (accents), acid `#E6FF3A` (highlights), cobalt `#1D43D8`, ink `#140C18` (type), cream
  `#F4EAD6` (page background), lime `#86DB2C` (rare accent).
- Type (SIL OFL): Anton (display, headings), Bricolage Grotesque (body), Shrikhand (cultural
  accent).
- Six cultures: professionals, free spirits, musicians, gamers, performers, Kerala.
- Event date, venue, organiser, contacts and line-up were placeholders. Do not invent them.

## Decisions

- pnpm workspace: `apps/api`, `apps/admin`, `apps/mobile`, `packages/shared`.
- `packages/shared` is the single data model: zod contracts, resource field definitions, role
  permissions, time and schedule logic. API, dashboard and app all import it.
- Versions: Expo SDK 58, React 19.3.0, NestJS 11, Prisma 7, Next 16, TypeScript 6, zod 4.
- Local database: project-owned Postgres 17 cluster in `.local/` on port 54329 (installed
  binaries; the machine's own Postgres service is not touched). Production: Supabase.

## Status (2026-11-30)

- Shared model, API, database, dashboard and app built. 51 tests, typecheck, format, dashboard
  build, app export (Android, iOS, web) and expo-doctor pass.
- Verified in browser: publish in dashboard appears in open app; offline fallback; saves persist.
- Android emulator (`trailmate_pixel`, API 35): debug build runs; core flows checked. Not
  verified: physical phone, release build, iOS, Supabase. Details in `docs/TEST_REPORT.md`.
- Initial commit `d5128ad` pushed to https://github.com/akshayka2004/Tricult-APP (`main`).
- Repository is **public** by the user's decision (2026-11-30): never commit secrets, private
  contacts or unapproved client material.
- Dev servers: API 4000, dashboard 3000, app web 8081 (started as background tasks).

## Working notes

- The preview tool may still read `D:\Projects\tricult\.claude\launch.json`. Check the server
  name before using `preview_start`; on 2026-11-29 it started the website's dev server by
  mistake (stopped at once, reported to the user). Otherwise run servers with background Bash.
- Long Bash heredocs fail in this environment; write files with the Write tool.
- Stop API and Expo servers before `pnpm install` (Windows file locks).
- Start servers with `node <bin>` rather than `pnpm exec`, so stopping the task stops the server
  (a `pnpm exec` child survived and blocked installs).
- Permission was denied for killing processes found by port; do not work around it.
- Android build: use Android Studio's JDK 21 (system JDK 25 not used). C: drive was down to
  about 7 GB free after the first build (Gradle cache).

## Open questions

- Copying assets or code from the website needs the user's permission first.
- No Supabase project, store accounts, publisher identity or final event facts supplied yet.
