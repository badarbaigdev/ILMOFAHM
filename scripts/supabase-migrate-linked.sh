#!/usr/bin/env bash
# Push pending SQL migrations to the linked Supabase project (NOT local Docker).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v supabase >/dev/null 2>&1 || {
  echo "error: install Supabase CLI" >&2
  exit 1
}

echo "This runs: supabase db push (linked remote project)."
echo "Link first: supabase link --project-ref <ref>"
read -r -p "Type 'push' to continue: " confirm
[[ "$confirm" == "push" ]] || {
  echo "Aborted."
  exit 1
}

supabase migration list
supabase db push
echo "Done. Re-check Platform → Backend & data and submit a test form."