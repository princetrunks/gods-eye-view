#!/usr/bin/env bash
# ShrineTech hub (Tekami, working name): serve God's Eye View on 127.0.0.1 only, for the Planner's /ge/ proxy.
# Run by the systemd user unit gods-eye.service. No public hostname, no tunnel route.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/share/mise/installs/node/24.22.1/bin:$PATH"
PORT="${GEV_PORT:-8242}"

# Keys come from the Planner vault (`creds`), never from a file: CESIUM_ION_TOKEN (3D tiles; baked into the bundle at build time),
# AISSTREAM_API_KEY (ships) and NASA_FIRMS_MAP_KEY or FIRMS_MAP_KEY (fires; the app reads FIRMS_MAP_KEY). All optional: whatever
# is in the vault is loaded, the rest stays keyless. Re-exec under `creds env` so no value reaches a file or the log.
# creds by full path: a systemd user unit's PATH has no ~/bin (until 2026-11-27 the token was never loaded for that reason).
# shrinetech/keys-watch.sh restarts this unit when the set of keys in the vault changes (gods-eye-keys.timer, every 10 min).
CREDS="${GEV_CREDS_BIN:-$HOME/bin/creds}"
if [ -z "${GEV_CREDS_DONE:-}" ] && [ -x "$CREDS" ]; then
  export GEV_CREDS_DONE=1
  keys="$("$CREDS" check '/^(CESIUM_ION_TOKEN|AISSTREAM_API_KEY|NASA_FIRMS_MAP_KEY|FIRMS_MAP_KEY)$/' 2>/dev/null | grep -v '(EMPTY)' | awk '{print $1}' | tr '\n' ' ' || true)"
  if [ -n "${keys// /}" ]; then
    echo "[gods-eye] keys from the vault: $keys"
    # shellcheck disable=SC2086
    exec "$CREDS" env $keys -- "$0" "$@"
  fi
  echo "[gods-eye] no keys in the vault: running keyless"
fi
if [ -z "${FIRMS_MAP_KEY:-}" ] && [ -n "${NASA_FIRMS_MAP_KEY:-}" ]; then export FIRMS_MAP_KEY="$NASA_FIRMS_MAP_KEY"; fi
unset NASA_FIRMS_MAP_KEY

# The token is baked into the bundle at build time, so rebuild when the commit or the token changes.
stamp="$(git rev-parse HEAD)-$( (git diff HEAD; git ls-files --others --exclude-standard -s 2>/dev/null) | sha256sum | cut -c1-8)-$(printf %s "${CESIUM_ION_TOKEN:-}" | sha256sum | cut -c1-12)"
if [ ! -f dist/.shrinetech-stamp ] || [ "$(cat dist/.shrinetech-stamp)" != "$stamp" ]; then
  echo "[gods-eye] building ($stamp)"
  npx --no-install vite build
  echo "$stamp" > dist/.shrinetech-stamp
fi
exec npx --no-install vite preview --host 127.0.0.1 --port "$PORT" --strictPort
