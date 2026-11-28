# ILMOFAHM — Data flows, state, and storage

**Status:** Active  
**Last updated:** 2026-11-01  
**Related:** [`architecture.md`](architecture.md), [`security-model.md`](security-model.md), [`09-vercel-preview-runbook.md`](09-vercel-preview-runbook.md)

This document explains how the browser, Next.js, and Supabase connect; how reads/writes work; and what is stored in cookies vs React state vs the database. It matches the live school-based product surface (`/school`, `/platform`).

## 1. System map

```mermaid
flowchart TB
  subgraph Browser
    UI[Client Components<br/>panels / forms / dialogs]
    Blob[Ephemeral UI state<br/>useState / useActionState]
  end

  subgraph Next["Next.js apps/web"]
    MW[Middleware<br/>session refresh + route guards]
    SC[Server Components<br/>page.tsx loaders]
    SA[Server Actions<br/>features/*/actions.ts]
    RH[Route Handlers<br/>e.g. /api/school/media]
  end

  subgraph Supabase
    Auth[Auth]
    DB[(PostgreSQL + RLS)]
    Store[Storage school-media]
  end

  UI -->|navigate| MW
  MW -->|cookies| Auth
  MW --> SC
  SC -->|getUser + select/rpc| DB
  SC -->|props| UI
  UI -->|form submit| SA
  SA -->|authorize + rpc| DB
  SA -->|revalidatePath| SC
  UI -->|sign + PUT file| RH
  RH -->|createSignedUploadUrl| Store
  UI -->|PUT bytes| Store
  SA -->|save public URL| DB
  Blob -.->|never source of truth| UI
```

**Rule of thumb**

| Layer | Owns |
| --- | --- |
| PostgreSQL | Business records (students, fees, exams, inventory, …) |
| Supabase Auth + cookies | Who is signed in |
| Supabase Storage | Image bytes; DB stores the public URL |
| React state | Dialogs, filters, form pending/error, local previews |
| URL / hostname | Which school/view is selected (candidate only) |

## 2. What is *not* used

Application source under `apps/web/src` does **not** use:

- `localStorage`
- `sessionStorage`

Do not put auth tokens, school IDs, or business data in browser storage. Auth is cookie-based via `@supabase/ssr`.

## 3. Cookies

### 3.1 Auth session (primary)

Set and refreshed by `@supabase/ssr` (`createServerClient` / `createBrowserClient` / middleware).

| Item | Detail |
| --- | --- |
| Typical name | `sb-<project-ref>-auth-token` (may be chunked / `base64-…`) |
| Contents | Supabase session (access + refresh material) |
| Options | `path=/`, `sameSite=lax`, `secure` on HTTPS/Vercel |
| Host routing | If `NEXT_PUBLIC_ROOT_DOMAIN` is a live apex, cookie `domain=.<apex>` so `admin.` and `{slug}.` share login |

Code: `apps/web/src/lib/supabase/{server,browser,middleware,cookie-options}.ts`.

Middleware must copy refreshed auth cookies onto **redirect** responses as well as `NextResponse.next`. Dropping `Set-Cookie` after a token refresh causes intermittent live logouts (browser keeps a rotated-out refresh token).

### 3.2 Legacy org/campus context (secondary)

HttpOnly cookies for the older organization workspace picker (`ORG_CONTEXT_COOKIE`, `CAMPUS_CONTEXT_COOKIE`). Live product routes redirect `/app/*` → `/school`. Prefer school membership resolution over these cookies for new work.

Code: `apps/web/src/features/platform/context/cookies.ts`.

### 3.3 Not in cookies

Student/fee/exam/inventory rows, timetable entries, uploaded file bytes.

## 4. State model

```mermaid
flowchart LR
  subgraph Durable
    DB[(Postgres)]
    Files[Storage objects]
  end

  subgraph Session
    Cookies[Auth cookies]
  end

  subgraph Ephemeral
    React[useState / useActionState]
    URL["URL ?school= / host slug"]
  end

  Cookies -->|identifies user| Next[Next server]
  Next -->|authorize + query| DB
  Next -->|signed upload| Files
  React -->|UX only| Next
  URL -->|tenant candidate| Next
```

| State | Lifetime | Example |
| --- | --- | --- |
| Server-loaded props | Until navigation / revalidation | List of students on `/school/students` |
| Action state | Until next action / remount | `{ error, success }` from `useActionState` |
| Local UI state | Component lifetime | Open dialog, selected timetable section, upload preview blob URL |
| URL params | Until changed | `?school=<uuid>`, `?section=` |
| Auth cookies | Session / refresh window | Signed-in user |

## 5. Flow: sign-in

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant A as Supabase Auth
  participant D as Postgres

  B->>N: POST Server Action signInAction
  N->>A: signInWithPassword(email, password)
  A-->>N: session
  N->>N: Set/refresh auth cookies
  N->>D: ensureProfileForUser / operator check
  N-->>B: redirect /school or /platform
  Note over B,N: Later requests: middleware getUser from cookies
```

Key files: `features/auth/actions.ts`, `app/auth/callback/route.ts`, `lib/supabase/middleware.ts`.

## 6. Flow: read a school page (e.g. students / timetable)

```mermaid
sequenceDiagram
  participant B as Browser
  participant MW as Middleware
  participant P as page.tsx Server Component
  participant Q as features/*/queries.ts
  participant D as Postgres RLS

  B->>MW: GET /school/students?school=…
  MW->>MW: Refresh auth cookies
  MW->>P: Continue
  P->>P: createServerSupabaseClient + getUser
  P->>D: loadSchoolContext membership
  P->>P: authorizeSchool permission
  P->>Q: listSchoolStudents / …
  Q->>D: select under RLS
  D-->>Q: rows
  Q-->>P: typed rows
  P-->>B: HTML + props to Client panel
```

**Authorization stack**

1. Authenticate (`getUser()`).
2. Resolve membership from DB.
3. Check app permission matrix (`features/schools/permissions.ts`).
4. Rely on RLS / RPC checks again on every query and mutation.
5. Never treat client-supplied school ID or role as sufficient alone.

## 7. Flow: write via Server Action (e.g. save fee payment)

```mermaid
sequenceDiagram
  participant B as Browser panel
  participant SA as Server Action
  participant D as Postgres RPC + RLS

  B->>SA: FormData via useActionState
  SA->>SA: validate input
  SA->>SA: authorizeSchool
  SA->>D: rpc create/update/record
  D-->>SA: ok / error
  SA->>SA: revalidatePath
  SA-->>B: { error, success }
  Note over B: Next render loads fresh server data
```

Pattern per feature module:

| File | Role |
| --- | --- |
| `queries.ts` | Server-only reads |
| `actions.ts` | Server Actions (writes) |
| `validate.ts` | Shared input rules (+ unit tests) |
| `*-panel.tsx` | Client UI |

## 8. Flow: image upload (logo / profile photo)

Multipart Server Actions are avoided for binaries (production body truncation risk). Uploads use signed Storage URLs.

```mermaid
sequenceDiagram
  participant B as Browser ImagePicker
  participant API as POST /api/school/media
  participant D as Postgres authz
  participant S as Storage
  participant SA as Save profile Server Action

  B->>API: JSON school_id, kind, file meta
  API->>D: getUser + authorizeSchool
  API->>S: createSignedUploadUrl service role
  API-->>B: signedUrl + publicUrl
  B->>S: PUT file bytes
  S-->>B: 200
  B->>SA: Form with photo_url / brand_logo_url only
  SA->>D: rpc update … photo_url
```

Requirements on live: `SUPABASE_SECRET_KEY`, `school-media` bucket migration, Auth URL allow-list. See runbook § media.

## 9. Tenancy selection

```mermaid
flowchart TD
  A[Request] --> B{ROOT_DOMAIN set?}
  B -->|no| C[Path mode<br/>/school?school=uuid]
  B -->|yes| D[Host mode<br/>slug.domain → school]
  C --> E[loadSchoolContext]
  D --> E
  E --> F{Active membership?}
  F -->|yes| G[Use school from DB membership]
  F -->|no| H[Deny / empty state]
```

Host slug and `?school=` are **candidates**. Trusted scope always comes from `school_memberships` (or platform support session) on the server.

## 10. Module wiring cheat sheet

```text
Browser UI (features/.../*-panel.tsx)
        │
        ├─ read path ──► app/school/<module>/page.tsx
        │                     │
        │                     ├─ lib/supabase/server.ts
        │                     ├─ features/schools/context.ts
        │                     ├─ features/schools/authorization.ts
        │                     └─ features/<domain>/queries.ts ──► Postgres
        │
        └─ write path ──► features/<domain>/actions.ts
                              ├─ validate.ts
                              ├─ authorizeSchool
                              └─ supabase.rpc / Storage sign ──► Postgres / Storage
```

## 11. Operator checklist (local vs live)

| Concern | Local | Live |
| --- | --- | --- |
| App origin | `NEXT_PUBLIC_APP_URL=http://localhost:3000` | `https://your-host` (not localhost) |
| Auth cookies | Host-only | Shared on `.<apex>` if host routing on |
| Secret key | Needed for media sign | Required in Vercel Production |
| Auth redirects | Localhost allow-list | Production Site URL + redirect URLs |
| Data | Synthetic fixtures only | Production project + migrations applied |

## 12. Related code entry points

| Concern | Path |
| --- | --- |
| Env | `apps/web/src/lib/env.ts` |
| Supabase clients | `apps/web/src/lib/supabase/` |
| Middleware | `apps/web/middleware.ts`, `lib/supabase/middleware.ts` |
| School context | `apps/web/src/features/schools/context.ts` |
| Permissions | `apps/web/src/features/schools/permissions.ts` |
| Media sign API | `apps/web/src/app/api/school/media/route.ts` |
| Media client upload | `apps/web/src/features/schools/media/client-upload.ts` |
