#!/usr/bin/env bash
# display: Restart app (zero downtime)
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Git pull, then restart the workers one by one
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
echo "🔁 Restarting the container (no restart:prod npm script for a zero-downtime restart)…"
docker restart "$CONTAINER"
echo "✅ Done"
REMOTE
