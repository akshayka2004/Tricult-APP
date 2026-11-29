# Environment

Development, staging and production each have their own database, storage bucket, secrets and
app build profile. All variables are described in `.env.example`. `pnpm setup:env` creates a
local `.env` with random secrets and never overwrites one. `.env` is ignored by Git.

| Where            | Variables                                                                                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API host         | `APP_ENV`, `PUBLIC_API_URL`, `CORS_ORIGINS`, `DATABASE_URL`, `DIRECT_DATABASE_URL`, `AUTH_MODE=supabase`, `SUPABASE_*`, `STORAGE_DRIVER=supabase`, `TRUST_PROXY_HOPS` |
| Dashboard host   | `API_INTERNAL_URL`                                                                                                                                                    |
| EAS environments | `EXPO_PUBLIC_API_URL`, and for production `APP_IDENTIFIER`                                                                                                            |

`SUPABASE_SERVICE_ROLE_KEY` goes on the API host only. Anything starting `EXPO_PUBLIC_` is
readable inside the app, so it must never be secret.

Set `TRUST_PROXY_HOPS` to the number of proxies in front of the API, otherwise rate limits treat
every visitor as one address.

## Supabase

1. Create a project per environment.
2. `DATABASE_URL` = pooled connection string; `DIRECT_DATABASE_URL` = direct one.
3. Create a **public** storage bucket named `media`.
4. Auth: turn off public sign-up, enable TOTP multi-factor, use asymmetric JWT signing keys.
5. Block the Data API from these tables (disable it, or enable row-level security on every table
   with no policies). The API connects as the database owner and enforces access itself; without
   this step the anonymous key could read tables directly.
