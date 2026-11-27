#!/usr/bin/env bash
# ShrineTech hub (Tekami, working name): serve God's Eye View on 127.0.0.1 only, for the Planner's /ge/ proxy.
# Run by the systemd user unit gods-eye.service. No public hostname, no tunnel route.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/share/mise/installs/node/24.22.1/bin:$PATH"
PORT="${GEV_PORT:-8242}"

# The Cesium ion token is optional (keyless Esri imagery without it). It lives in the Planner vault as
# CESIUM_ION_TOKEN; re-exec under `creds env` so the value never reaches a file or the log.
if [ -z "${CESIUM_ION_TOKEN:-}" ] && [ -z "${GEV_CREDS_DONE:-}" ] && command -v creds >/dev/null \
   && creds check CESIUM_ION_TOKEN >/dev/null 2>&1; then
  export GEV_CREDS_DONE=1
  exec creds env CESIUM_ION_TOKEN -- "$0" "$@"
fi

# The token is baked into the bundle at build time, so rebuild when the commit or the token changes.
stamp="$(git rev-parse HEAD)-$( (git diff HEAD; git ls-files --others --exclude-standard -s 2>/dev/null) | sha256sum | cut -c1-8)-$(printf %s "${CESIUM_ION_TOKEN:-}" | sha256sum | cut -c1-12)"
if [ ! -f dist/.shrinetech-stamp ] || [ "$(cat dist/.shrinetech-stamp)" != "$stamp" ]; then
  echo "[gods-eye] building ($stamp)"
  npx --no-install vite build
  echo "$stamp" > dist/.shrinetech-stamp
fi
exec npx --no-install vite preview --host 127.0.0.1 --port "$PORT" --strictPort
