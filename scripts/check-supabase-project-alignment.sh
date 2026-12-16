#!/usr/bin/env bash
# Compare Supabase project ref in apps/web/.env.local vs CLI-linked project.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/apps/web/.env.local"
LINKED_REF_FILE="$ROOT/supabase/.temp/project-ref"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "No apps/web/.env.local — copy from .env.example first."
  exit 1
fi

APP_URL="$(grep -E '^NEXT_PUBLIC_SUPABASE_URL=' "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'")"
APP_REF=""
if [[ "$APP_URL" =~ https://([a-z0-9]+)\.supabase\.co ]]; then
  APP_REF="${BASH_REMATCH[1]}"
elif [[ "$APP_URL" =~ 127\.0\.0\.1|localhost ]]; then
  APP_REF="local"
else
  APP_REF="(unknown)"
fi

CLI_REF="(not linked)"
if [[ -f "$LINKED_REF_FILE" ]]; then
  CLI_REF="$(tr -d '[:space:]' <"$LINKED_REF_FILE")"
fi

echo "App (.env.local) Supabase: $APP_REF"
echo "CLI linked project ref:     $CLI_REF"

if [[ "$APP_REF" == "local" ]]; then
  echo "OK — app targets local stack; use: supabase db reset / supabase migration up"
  exit 0
fi

if [[ "$APP_REF" == "$CLI_REF" ]]; then
  echo "OK — app and CLI use the same hosted project."
  exit 0
fi

echo ""
echo "MISMATCH — db push --remote updates $CLI_REF but the web app talks to $APP_REF."
echo "(With two Supabase accounts: login to the account that OWNS the app project, then link + push.)"
echo ""
echo "Fix one of:"
echo "  1) Dev: supabase login   # dev account"
echo "     supabase link --project-ref $APP_REF && supabase db push --remote"
echo "  2) Point .env.local at project $CLI_REF (Dashboard → API keys for that project)"
echo "  3) Live is separate: use Vercel Production env for the live project; push migrations again after link — see docs/12-local-vs-live-supabase-manual.md"
exit 1