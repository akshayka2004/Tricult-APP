# API

Interactive documentation: `/docs` on a development server (off in staging and production).
Base path `/v1`. Errors always look like:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Check the highlighted fields",
  "details": [{ "field": "endAt", "message": "The end must be after the start" }]
}
```

## Public

| Method and path             | Purpose                                                                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`               | Service and database check                                                                                                       |
| `GET /v1/bundle`            | All published content; honours `If-None-Match`                                                                                   |
| `GET /v1/events`            | Current edition                                                                                                                  |
| `GET /v1/{collection}`      | `cultures activities programme map facilities businesses vendors exhibitors food products offers announcements faqs information` |
| `GET /v1/{collection}/{id}` | One item                                                                                                                         |
| `POST /v1/analytics`        | Up to 50 anonymous events                                                                                                        |
| `POST /v1/feedback`         | `{ message, rating? }`                                                                                                           |

Lists accept `page`, `pageSize` (max 200), `q`, `sort`, `order`, and the filters `category type
cultureId mapPointId businessId activityStatus priority sponsorTier featured pinned kind`.
Media upload and management are under `/v1/admin/media`; there is no public media API.

## Sign-in

| Method and path          | Purpose                              |
| ------------------------ | ------------------------------------ |
| `POST /v1/auth/login`    | `{ email, password, code? }` → token |
| `GET /v1/auth/me`        | Signed-in account                    |
| `POST /v1/auth/logout`   | End all sessions (local mode)        |
| `POST /v1/auth/password` | Change password (local mode)         |

## Administration (Bearer token)

| Path                                                                          | Purpose                                                           |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `/v1/admin/content/{resource}`                                                | List (`eventId`, `status`, `q`, filters, sort), create            |
| `/v1/admin/content/{resource}/{id}`                                           | Read, `PATCH`, `DELETE` (not while published)                     |
| `/v1/admin/content/{resource}/{id}/status`                                    | `{ status }`                                                      |
| `/v1/admin/programme/conflicts`                                               | Overlaps in the same location                                     |
| `/v1/admin/events`, `/{id}`, `/{id}/status`, `/{id}/current`, `/{id}/preview` | Editions                                                          |
| `/v1/admin/media`                                                             | Upload (multipart `file`, `altText`, `rightsOwner`), edit, delete |
| `/v1/admin/users`                                                             | Accounts and roles                                                |
| `/v1/admin/overview`, `/analytics`, `/audit`, `/feedback`                     | Insight                                                           |

Resources: `cultures activities map-points businesses products offers announcements faqs
info-pages`.

## Roles

| Role              | May                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Super Admin       | Everything, including accounts                                                                              |
| Operations Admin  | All content and media, edit and publish editions, analytics, audit log                                      |
| Content Manager   | Write and publish cultures, programme, map, announcements, FAQs, information; upload media; read businesses |
| Content Moderator | Write, approve and archive businesses, products and offers; upload media                                    |

Permanent deletion needs Super Admin or Operations Admin.
