#!/usr/bin/env bash
# Copy local presentation HTML into Next public/ for browser preview (not committed).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/presentations/intro-deck.html"
DEST_DIR="$ROOT/apps/web/public/marketing"
DEST="$DEST_DIR/intro-deck.html"

if [[ ! -f "$SRC" ]]; then
  echo "error: missing $SRC (presentations are local-only)" >&2
  exit 1
fi

mkdir -p "$DEST_DIR"
cp "$SRC" "$DEST"
echo "Copied intro deck to $DEST (gitignored — safe for local preview only)"