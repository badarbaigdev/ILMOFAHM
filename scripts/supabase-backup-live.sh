#!/usr/bin/env bash
# Logical SQL dump of a HOSTED Supabase project (live or dev cloud).
#
# Usage:
#   ./scripts/supabase-backup-live.sh                    # project currently linked via supabase link
#   ./scripts/supabase-backup-live.sh <project-ref>      # explicit ref, e.g. klnnrryvkicmcfgqbmmk
#
# Auth: supabase login (account that owns the project), or SUPABASE_ACCESS_TOKEN.
# DB password: Dashboard → Project Settings → Database → Database password
#   export SUPABASE_DB_PASSWORD='...'   # or pass when CLI prompts (-p)
#
# Store dumps off-machine; chmod 600; never commit to git (may contain real school data).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v supabase >/dev/null 2>&1 || {
  echo "error: install Supabase CLI" >&2
  exit 1
}

PROJECT_REF="${1:-}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups/ilmofahm}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"

if [[ -n "$PROJECT_REF" ]]; then
  LABEL="$PROJECT_REF"
else
  if [[ -f supabase/.temp/project-ref ]]; then
    LABEL="$(tr -d '[:space:]' <supabase/.temp/project-ref)"
  else
    LABEL="linked"
  fi
fi

OUT="$BACKUP_DIR/ilmofahm-${LABEL}-${STAMP}.sql"

echo "Backup target: hosted project ${LABEL}"
echo "Writing: $OUT"
echo "(Postgres only — Storage files/logos are not in this dump.)"
echo ""

DUMP_ARGS=(db dump -f "$OUT")
if [[ -n "$PROJECT_REF" ]]; then
  DUMP_ARGS+=(--remote="$PROJECT_REF")
else
  DUMP_ARGS+=(--remote)
fi

if [[ -n "${SUPABASE_DB_PASSWORD:-}" ]]; then
  DUMP_ARGS+=(-p "$SUPABASE_DB_PASSWORD")
fi

supabase "${DUMP_ARGS[@]}"

chmod 600 "$OUT" 2>/dev/null || true
echo "ok: $(wc -c <"$OUT") bytes"
echo "Tip: copy to USB/cloud vault; run ./scripts/check-supabase-project-alignment.sh to confirm which ref you backed up."