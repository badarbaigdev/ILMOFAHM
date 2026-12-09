#!/usr/bin/env bash
# Quick check that apps/web has Supabase env vars (local file or exported shell).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT/apps/web/.env.local"

load_env() {
  if [[ -f "$ENV_FILE" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$ENV_FILE"
    set +a
  fi
}

load_env

missing=()
[[ -n "${NEXT_PUBLIC_SUPABASE_URL:-}" ]] || missing+=("NEXT_PUBLIC_SUPABASE_URL")
[[ -n "${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-}" ]] || missing+=("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
[[ -n "${NEXT_PUBLIC_APP_URL:-}" ]] || missing+=("NEXT_PUBLIC_APP_URL")

if [[ ${#missing[@]} -gt 0 ]]; then
  echo "error: missing in $ENV_FILE or environment: ${missing[*]}" >&2
  echo "Copy apps/web/.env.example → apps/web/.env.local and fill values." >&2
  exit 1
fi

host="$(node -e "try{console.log(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host)}catch{console.log('invalid')}")"
echo "ok: NEXT_PUBLIC_SUPABASE_URL host=$host"
echo "ok: NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}"
if [[ -n "${SUPABASE_SECRET_KEY:-}" ]]; then
  echo "ok: SUPABASE_SECRET_KEY is set (server-only)"
else
  echo "warn: SUPABASE_SECRET_KEY not set (forms work; uploads/diagnostics limited)"
fi