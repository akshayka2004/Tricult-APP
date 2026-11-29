# Architecture

```
 Organiser ── Dashboard (Next.js) ──┐
                                    ├── API (NestJS) ── PostgreSQL
 Attendee ─── App (Expo) ───────────┘         └──────── Media storage
```

## One data model

`packages/shared` lists every content type and its fields once (`resources.ts`). From that list:

- the API builds its zod validation and its API documentation schemas;
- the dashboard builds its tables and forms;
- the app uses the matching TypeScript contracts (`contracts.ts`).

A test compares the database enums with the shared lists. Adding a field means: Prisma schema and
migration, `resources.ts`, `contracts.ts`, then the screen that shows it.

## How changes reach phones

1. The dashboard writes through the API, which discards its cached public document.
2. The app asks `GET /v1/bundle` every 30 seconds while open, and again when it returns to the
   foreground or regains a connection. It sends the version it already has.
3. Nothing changed: the API answers `304` with no body. Otherwise the app receives the whole
   published document, saves it, and redraws.

One document keeps offline support simple and consistent: if the app has it, every screen works.
It suits an event of hundreds of items. If content grows far beyond that, split the bundle by
collection (the list endpoints already exist) or add delta updates. A busy venue shares network
addresses, so the public rate limit is deliberately high.

## Publication rules

All visibility rules are in `apps/api/src/modules/bundle.ts`; the public list endpoints read the
same result. Attendees see an item only when it is published, belongs to the current published
edition, its module is on, and (announcements, offers) it is inside its time window. Links to
hidden items are removed. Dietary tags and allergens are withheld unless marked verified.

Editing a published item changes it immediately, so it needs publishing permission. There is no
separate draft copy of a live item; unpublish it to rework it.

## Held back from this release: the venue map

`MAP_RELEASED` in `packages/shared/src/release.ts` is `false`. The API drops the map module and
map image, the app hides the map tab and every link to it, and the dashboard hides the map editor
and position fields. Locations themselves stay, for facilities and booth numbers. The code is
kept. To bring the map back:

1. Set `MAP_RELEASED` to `true` there and in `apps/mobile/app.config.ts`.
2. Remove the `expo-location` entry under `expo.autolinking.exclude` in
   `apps/mobile/package.json` (a test checks that steps 1 and 2 agree).
3. Restore the map wording in the privacy policy draft and store listing, and re-check them.

## Self-contained test build

With `EXPO_PUBLIC_DEMO_CONTENT=true` the app uses the content in `apps/mobile/demo`, which is
generated from demonstration data by `scripts/make-demo-content.mjs`. It sends nothing, hides
feedback and cannot be built for production. Ordinary builds leave those files out.

## Security

- Every route needs a signed-in administrator unless marked public; a protected route without an
  access rule is refused.
- Roles are read from the database on every request.
- Deployed environments must use Supabase Auth. Local password sign-in (scrypt, lockout,
  revocable 8-hour tokens) exists for development and refuses to start in production.
- Super Admin and Operations Admin need a second factor in Supabase mode
  (`REQUIRE_ADMIN_MFA`).
- The dashboard keeps the token in an HttpOnly, SameSite=Strict cookie.
- Uploads are re-encoded to WebP, which removes metadata and rejects SVG and disguised files.
  Stored media is public to anyone who has its random address, including images attached to drafts.
- Sensitive operations are written to the audit log.
- The app holds no keys.

## Decisions and defaults

| Decision                                                    | Reason                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| Percentage map coordinates, no map provider                 | Works offline on any screen, no cost                                |
| No PostGIS                                                  | Nothing needs spatial queries; distances are computed on the phone  |
| No Redis or queue                                           | Scheduled publication is a time filter at read time                 |
| Facilities are map locations                                | One record for the list and the map                                 |
| Food stalls are businesses of type FOOD, menus are products | One system for all listings                                         |
| Role-to-permission table in code                            | Four fixed roles; database tables would add no control              |
| Roles for later releases not created                        | No feature uses them yet                                            |
| Rate limits in memory                                       | Correct for one API instance; use a shared store before scaling out |

## Later releases

Add tables by migration when a module is built. Favourites already carry the event id and type, so
they can sync to an account. Remote push can use the Expo Notifications setup already present.
