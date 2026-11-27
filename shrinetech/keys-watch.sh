#!/usr/bin/env bash
# Restart gods-eye.service when the Tekami keys in the Planner vault change (added, removed or updated), so a key Chuck adds on
# the Credentials page is picked up within one timer tick (gods-eye-keys.timer, every 10 min). Reads NAMES and update times only
# (`creds check`), never a value. State: ~/.local/state/gods-eye/keys.sig.
set -euo pipefail
CREDS="${GEV_CREDS_BIN:-$HOME/bin/creds}"
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/gods-eye"
mkdir -p "$STATE"
sig="$("$CREDS" check '/^(CESIUM_ION_TOKEN|AISSTREAM_API_KEY|NASA_FIRMS_MAP_KEY|FIRMS_MAP_KEY)$/' 2>/dev/null | sed -E 's/  — .*(\[updated)/ \1/' | sort | sha256sum | cut -c1-16 || true)"
old="$(cat "$STATE/keys.sig" 2>/dev/null || true)"
echo "$sig" > "$STATE/keys.sig"
if [ -n "$old" ] && [ "$sig" != "$old" ] && systemctl --user is-active --quiet gods-eye.service; then
  echo "[gods-eye-keys] the vault's Tekami keys changed: restarting gods-eye"
  systemctl --user restart gods-eye.service
fi
