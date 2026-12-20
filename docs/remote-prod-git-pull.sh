#!/usr/bin/env bash
# display: Git pull
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Pull the latest code on the server; static files are live right away
set -euo pipefail
cd "$(dirname "$0")/.."  # run from the folder with package.json

HOST="157.230.24.234"
SSH_USER="root"
KEY="$HOME/.ssh/do_157_230_24_234"
APP_DIR="MuSemantiQ-docs"          # repository checkout on the server (relative to ~)
BRANCH="main"

SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)

echo "📤 Uploading docs/web-app/env/prod.json…"
scp "${SSH_OPTS[@]}" "docs/web-app/env/prod.json" "$SSH_USER@$HOST:$APP_DIR/docs/web-app/env/prod.json"

ssh "${SSH_OPTS[@]}" "$SSH_USER@$HOST" "APP_DIR='MuSemantiQ-docs' WORK_DIR='' BRANCH='main' CONTAINER='musemantiq-docs-prod' bash -s" <<'REMOTE'
set -euo pipefail
cd ~ && cd "$APP_DIR"

echo "🌐 Fetching origin/${BRANCH}…"
git fetch -q origin "$BRANCH"
git reset -q --hard "origin/$BRANCH"
echo "📌 Now at $(git log -1 --format='%h %s')"
echo "ℹ Static files are served from disk, so they are live now (code changes need a restart)."
echo "✅ Done"
REMOTE
