# Database

PostgreSQL through Prisma. The authoritative definition is
`apps/api/prisma/schema.prisma`; migrations are in `apps/api/prisma/migrations`.

| Table                      | Holds                            | Notes                                                     |
| -------------------------- | -------------------------------- | --------------------------------------------------------- |
| Event                      | One edition                      | Time zone, modules, map image. One row may be `isCurrent` |
| CultureZone → `Culture`    | Culture profiles                 | Gallery is a list of media ids                            |
| ProgrammeItem → `Activity` | Sessions                         | `previousStartAt/EndAt` record published time changes     |
| MapPoint                   | Places and facilities            | Position as percentages of the map image                  |
| Business                   | Vendors, exhibitors, food stalls | `type`, sponsor tier                                      |
| Product                    | Products, services, menu items   | Dietary data gated by `dietaryVerified`                   |
| Offer                      | Time-limited offers              |                                                           |
| Announcement               | News and alerts                  | Scheduled and expiring                                    |
| Faq, InfoPage              | Event information                |                                                           |
| MediaAsset                 | Image metadata                   | Alt text and rights owner required                        |
| AdminUser                  | Staff accounts                   | Roles array                                               |
| AuditLog                   | Administrative actions           |                                                           |
| AnalyticsEvent             | Anonymous counts                 | No device or network identifiers                          |
| Feedback                   | Attendee messages                | Anonymous                                                 |

Common columns on content: `status` (DRAFT, IN_REVIEW, PUBLISHED, ARCHIVED), `isDemo`,
`sortOrder`, `createdAt`, `updatedAt`. Content belongs to an event and is deleted with it
(no API deletes events). Images in use cannot be deleted.

There is no Favourite table: favourites stay on the device in version 1.

## Changing the schema

```
pnpm --filter @tricult/api db:migrate:dev --name describe_the_change
```

Never edit an applied migration. Keep changes additive so installed apps keep working.

## Backups and retention

Enable Supabase daily backups (point-in-time recovery for the event days) and rehearse a restore
before launch. Decide how long to keep `AnalyticsEvent` and `Feedback` rows; no automatic
deletion exists yet.
