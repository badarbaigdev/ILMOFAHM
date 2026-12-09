# Supabase operations and environments

Operator guide for **local vs live** Supabase, migrations, form submissions, and backups.

## Golden rule: separate projects

| Environment | Supabase | Env file / host |
| --- | --- | --- |
| **Local** | Docker via `./scripts/supabase-local.sh start` **or** a dedicated *dev* cloud project | `apps/web/.env.local` |
| **Preview (Vercel)** | Non-production project only | Vercel *Preview* env vars |
| **Production** | Production project | Vercel *Production* env vars |

Do **not** point local and production at the same project unless you accept that every local test writes real data. Prefer **two Supabase projects** (dev + prod) with the same migrations applied to both.

## One-time setup

### 1. Install tooling

- Supabase CLI, Docker (for local DB), Node 18+

### 2. Local Supabase (optional)

```bash
./scripts/supabase-local.sh start
./scripts/supabase-local.sh status   # copy API URL and anon/publishable key
```

### 3. Linked cloud project (dev or prod)

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase migration list --remote
```

### 4. Web app env

```bash
cp apps/web/.env.example apps/web/.env.local
# Fill from supabase status (local) or Project Settings → API (cloud)
./scripts/check-app-supabase-env.sh
```

Required for public forms:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL` (localhost locally; `https://…` on production)

Recommended on server:

- `SUPABASE_SECRET_KEY` (service role) — media uploads + backend diagnostics row counts

Optional debugging:

- `FORM_SUBMIT_DEBUG=true` — show operator hints on failed form submits (staging only)

### 5. Vercel production

In **Production** context only, set the same variable names with the **production** Supabase project. Redeploy after changes.

`NEXT_PUBLIC_APP_URL` must be your live `https://` origin (not localhost).

Supabase **Authentication → URL configuration**: Site URL and redirect allow-list must include your live app and `admin.` host if used.

## Apply migrations

Migrations live in `supabase/migrations/` (source of truth). Authoring guide: `supabase/MIGRATIONS.md`.

| Target | Command |
| --- | --- |
| Local Docker (wipes data) | `./scripts/supabase-local.sh reset` |
| Local Docker (incremental) | `supabase migration up` or `supabase db push --local` |
| Linked cloud | `./scripts/supabase-migrate-linked.sh` or `supabase db push --remote` |

**Marketing forms** need at least:

- `20261208120000_marketing_inbound_leads.sql`
- `20261208130000_fix_marketing_inbound_audit_calls.sql` (fixes submit RPC if the first version had a bad audit call)

**Never** edit applied migrations on a shared DB; add a new forward migration instead.

Pending school RBAC (branch `school-roles`): `20261209140000_school_teacher_section_rbac.sql` — push after review with `supabase db push`.

### CLI: `failed to initialise login role: TransportError`

**CLI v4+** targets **local Docker by default**. For your linked cloud project, always pass **`--remote`** (`migration list --remote`, `db push --remote`). If you see `ECONNREFUSED 127.0.0.1:54322`, you ran a local-target command without `supabase start`.

Linked remote commands call Supabase Management API (`/v1/projects/<ref>/cli/login-role`) before opening Postgres. A **TransportError** is usually network or auth, not a broken SQL file.

1. `supabase login` (refresh session).
2. Retry: `supabase migration list --remote --debug` and confirm `HTTP POST: .../cli/login-role` succeeds.
3. Check VPN/firewall/DNS to `api.supabase.com`; try another network if it fails consistently.
4. Ensure the project is not paused (Dashboard → project status).
5. Upgrade CLI (v2.121+ is fine; v3.x fixes some transport bugs): [CLI updates](https://supabase.com/docs/guides/cli/getting-started#updating-the-supabase-cli).

If login-role keeps failing but you have the DB password from **Project Settings → Database**, you can apply migrations with a direct URL (one-off):

```bash
supabase db push --db-url "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres"
```

(`--db-url` skips the login-role handshake.)

Migration authoring notes: `supabase/MIGRATIONS.md` (keep only `*_*.sql` files under `supabase/migrations/`).

## Seed data

| Script | Scope |
| --- | --- |
| `supabase/seed.sql` | Runs on `supabase db reset` (local only by default) |
| `./scripts/seed-dev-fixtures.sh` | Re-load dev fixtures locally |
| `./scripts/seed-dev-fixtures.sh --linked` | **Dangerous** — requires typing `seed-develop` |

Do **not** run seeds against production.

## Verify after deploy

1. `GET /api/health` — app process only (no DB).
2. Platform → **Operations → Backend & data** — RPC/table checks and row counts.
3. Submit a test **Contact** form; on failure note **Reference** code (e.g. `PGRST202` = migration missing).
4. As **platform operator**, check **Marketing inbound** and **Registration requests**.

### Where submissions go

| Form | Table | Admin UI |
| --- | --- | --- |
| Contact, demo, free trial | `marketing_inbound_leads` | Marketing inbound menus |
| Register school | `school_applications` | Schools → Registration requests |

## Backups

```bash
./scripts/supabase-backup-linked.sh
# or
supabase db dump --linked -f ~/backups/ilmofahm/manual.sql
```

Supabase cloud also provides point-in-time recovery on paid plans — enable in the dashboard.

Never commit SQL dumps or `.env` files to git.

## Troubleshooting form → admin

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Success UI but no rows | Wrong Supabase project / migrations not pushed | `supabase db push`, match Vercel env URL to project |
| Reference `PGRST202` | RPC missing | Push marketing migrations |
| Reference `env_missing` | Vercel env not set | Set public Supabase vars; redeploy |
| Reference `PGRST205` | Table missing | Push all migrations |
| Empty admin lists, checks pass | Not signed in as operator | Bootstrap operator; use Platform nav |
| `42501` on real submit | Honeypot filled or policy | Leave hidden `website` field empty |

## Related docs

- [`05-environments-and-deployment.md`](05-environments-and-deployment.md)
- [`09-vercel-preview-runbook.md`](09-vercel-preview-runbook.md)
- Local runbook (gitignored on disk): `docs/10-local-development-and-database-runbook.md`