#!/usr/bin/env bash
# display: Rebuild and run app
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Git pull, rebuild the image and start the app container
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

ssh "${SSH_OPTS[@]}" "$SSH_USER@$HOST" "APP_DIR='MuSemantiQ-docs' WORK_DIR='' BRANCH='main' CONTAINER='musemantiq-docs-prod' COMPOSE_FILE='docs/docker-compose.prod.app.yml' TMP_KEY='docs/web-app/ssl/key.tmp.pem' TMP_CERT='docs/web-app/ssl/cert.tmp.pem' bash -s" <<'REMOTE'
set -euo pipefail
cd ~ && cd "$APP_DIR"

echo "🌐 Fetching origin/${BRANCH}…"
git fetch -q origin "$BRANCH"
git reset -q --hard "origin/$BRANCH"
echo "📌 Now at $(git log -1 --format='%h %s')"
# The app starts on the temporary certificate until Let's Encrypt issues the real one
if [ ! -f "$TMP_KEY" ] || [ ! -f "$TMP_CERT" ]; then
  echo "🔑 Creating the temporary self-signed certificate…"
  mkdir -p "$(dirname "$TMP_KEY")" "$(dirname "$TMP_CERT")"
  openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=localhost" -keyout "$TMP_KEY" -out "$TMP_CERT" 2>/dev/null
fi
touch output.log
echo "🚢 Building and starting ${CONTAINER}…"
docker compose -f "$COMPOSE_FILE" up --build -d --remove-orphans
docker image prune -f >/dev/null
docker compose -f "$COMPOSE_FILE" ps
echo "✅ Done"
REMOTE
