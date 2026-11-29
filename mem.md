# TRICULT APP: working memory

Things to remember across sessions. Read before working. Update when the user adds a rule, makes
a decision, or the project state changes. The repository is public: keep secrets and private
details out of this file.

Last updated: 2026-11-30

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

## Release decisions (2026-11-30)

- **All map features stay dormant in this release** (organiser instruction relayed by the user).
  Done: `MAP_RELEASED` switch; code kept. See `docs/ARCHITECTURE.md`.
- Friends' test APK carries **bundled demonstration content** (user's choice), no server.
- Usage counts changed to off by default for store compliance.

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
- Versions: Expo SDK 58, React 19.3.0 (pinned for the whole workspace), NestJS 11, Prisma 7,
  Next 16, TypeScript 6, zod 4.
- Local database: project-owned Postgres 17 cluster in `.local/` on port 54329 (installed
  binaries; the machine's own Postgres service is not touched). Production: Supabase.
- GitHub: https://github.com/akshayka2004/Tricult-APP, branch `main`. **Public** by the user's
  decision (2026-11-30): never commit secrets, private contacts or unapproved client material.
- Commit and push only when the user asks.

## Status (2026-11-30)

- Map hidden, Privacy screen, privacy manifest, permission clean-up, release check script and
  privacy policy draft added. 53 tests pass. Committed and pushed as `f6d83af`; CI passed.
- Test APK: `dist/TRICULT-test-1.0.0.apk` (not committed). Verified offline on the emulator.
  Debug-key signed: testing only.
- Not store-ready: see `docs/STORE_SUBMISSION_CHECKLIST.md`.
- Not verified: physical phone, iOS, reminder delivery, Supabase.
- Disk clean-up group A done (user approved). Groups B to E in `.local/disk-audit.md` await a
  decision.

## Next steps

1. Share the test APK; collect feedback.
2. Check reminder delivery on a physical phone.
3. Host API and database; EAS builds (owner accounts).
4. Dashboard multi-factor enrolment; crash reporting; lint; accessibility and load passes.

## Waiting on the owner

- Supabase project; Expo, Apple Developer and Google Play accounts.
- Publisher name, permanent app identifier (`in.tricult.app` is provisional), privacy policy and
  support links.
- Real event content and approved artwork.

## Working notes

- The preview tool may still read `D:\Projects\tricult\.claude\launch.json`. Check the server
  name before using `preview_start`; on 2026-11-29 it started the website's dev server by
  mistake (stopped at once, reported to the user; that folder not inspected). Run servers with
  background Bash instead.
- Long Bash heredocs fail in this environment; write files with the Write tool.
- Stop API and Expo servers before `pnpm install` (Windows file locks).
- Start servers with `node <bin>` rather than `pnpm exec`, so stopping the task stops the server
  (a `pnpm exec` child survived and blocked installs).
- Permission was denied for killing processes found by port; do not work around it.
- Android build: Android Studio's JDK 21, not the system JDK 25. C: drive was down to about
  7 GB free after the first build.
- GitHub CLI is not installed. CI results can be read from the public GitHub API.
- `scripts/e2e-sync.mjs publish|archive` publishes a test announcement; archive it afterwards.
