#!/usr/bin/env bash
# Builds the Classidy app (../mobile, Expo) for the web and puts it in
# public/app, so the site serves it at /app. Runs before `next build`.
# Set SKIP_WEB_APP=1 to skip (e.g. for a quick site-only build).
set -euo pipefail
if [ "${SKIP_WEB_APP:-}" = "1" ]; then echo "[web-app] skipped"; exit 0; fi
HERE="$(cd "$(dirname "$0")/.." && pwd)"
APP="$HERE/../mobile"
if [ ! -f "$APP/package.json" ]; then
  echo "[web-app] ../mobile not found; is 'Include files outside the root directory' on in Vercel?" >&2
  exit 1
fi
cd "$APP"
[ -d node_modules ] || npm ci --no-audit --no-fund
rm -rf "$HERE/public/app"
EXPO_NO_TELEMETRY=1 npx expo export --platform web --output-dir "$HERE/public/app"
echo "[web-app] exported to public/app"
