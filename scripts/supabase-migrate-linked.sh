#!/usr/bin/env bash
# Push pending SQL migrations to the linked Supabase project (NOT local Docker).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v supabase >/dev/null 2>&1 || {
  echo "error: install Supabase CLI" >&2
  exit 1
}

echo "This runs: supabase db push --remote (linked cloud project)."
echo "CLI v4+ defaults to local Docker; --remote is required for hosted Supabase."
echo "Link first: supabase link --project-ref <ref>"
read -r -p "Type 'push' to continue: " confirm
[[ "$confirm" == "push" ]] || {
  echo "Aborted."
  exit 1
}

list_migrations() {
  supabase migration list --remote "$@"
}

if ! list_migrations; then
  echo ""
  echo "migration list failed (often TransportError on login-role)."
  echo "Retrying once in 3s..."
  sleep 3
  if ! list_migrations; then
    echo ""
    echo "Still failing. Try:"
    echo "  supabase login"
    echo "  supabase migration list --debug"
    echo "See docs/11-supabase-operations-and-environments.md (TransportError section)."
    exit 1
  fi
fi

if ! supabase db push --remote; then
  echo ""
  echo "db push failed. Run: supabase db push --debug"
  echo "If login-role transport fails, use --db-url with the pooled connection string."
  exit 1
fi

echo "Done. Re-check Platform → Backend & data and submit a test form."