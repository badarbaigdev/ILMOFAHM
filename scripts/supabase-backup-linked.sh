#!/usr/bin/env bash
# Dump the linked Supabase database to a timestamped SQL file (schema + data).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v supabase >/dev/null 2>&1 || {
  echo "error: install Supabase CLI" >&2
  exit 1
}

BACKUP_DIR="${BACKUP_DIR:-$HOME/backups/ilmofahm}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$BACKUP_DIR/ilmofahm-linked-$STAMP.sql"

echo "Writing backup to $OUT"
echo "(Uses the CLI-linked hosted project. For live with explicit ref, use ./scripts/supabase-backup-live.sh)"
supabase db dump --remote -f "$OUT"
echo "ok: $(wc -c <"$OUT") bytes"
echo "Store off-machine; never commit dumps to git."