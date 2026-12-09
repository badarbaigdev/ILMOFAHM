#!/usr/bin/env bash
# Clear cached Supabase local image versions (fixes bogus tags like postgrest:v17.1).
# Preserves linked-cloud metadata under supabase/.temp/.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

TEMP="$ROOT/supabase/.temp"
mkdir -p "$TEMP"

echo "Stopping local Supabase (if any)..."
supabase stop --no-backup 2>/dev/null || true

echo "Removing cached local image version pins in supabase/.temp/ ..."
for f in rest-version postgres-version gotrue-version storage-version storage-migration; do
  rm -f "$TEMP/$f"
done

echo "Done. Next:"
echo "  1) Upgrade CLI:  brew upgrade supabase   OR   npm install -g supabase@latest"
echo "     (Recommended v3.x; your config uses Postgres major_version 15 in config.toml)"
echo "  2) ./scripts/supabase-local.sh start"
echo ""
echo "If pulls still time out, fix DNS/network or use linked cloud only: supabase db push"