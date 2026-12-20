#!/usr/bin/env bash
# display: Issue / renew certificate
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Let's Encrypt certificate + daily renewal cron, then restart the app
set -euo pipefail
cd "$(dirname "$0")/.."  # run from the folder with package.json

HOST="157.230.24.234"
SSH_USER="root"
KEY="$HOME/.ssh/do_157_230_24_234"
APP_DIR="MuSemantiQ-docs"          # repository checkout on the server (relative to ~)
BRANCH="main"

SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)

# Wildcard certificate (*.domain, DNS challenge at DigitalOcean): CERTBOT_MODE=generate-wildcard ./remote-prod-run-certbot.sh
ssh "${SSH_OPTS[@]}" "$SSH_USER@$HOST" "APP_DIR='MuSemantiQ-docs' WORK_DIR='' CONTAINER='musemantiq-docs-prod' CERTBOT_COMPOSE_FILE='docs/docker-compose.prod.certbot.yml' DOMAIN='musemantiq.com' DOMAIN_EMAIL='guseyn@guseyn.com' CERTBOT_MODE='${CERTBOT_MODE:-generate}' APP_ROOT='docs/web-app/' bash -s" <<'REMOTE'
set -euo pipefail
cd ~ && cd "$APP_DIR"
mkdir -p "${APP_ROOT}.well-known/acme-challenge" "${APP_ROOT}ssl"
chmod +x docs/certbot-entry.sh
export DOMAIN DOMAIN_EMAIL CERTBOT_MODE

echo "🔐 Requesting the certificate ($CERTBOT_MODE) for ${DOMAIN}…"
docker compose -f "$CERTBOT_COMPOSE_FILE" run --rm certbot
docker compose -f "$CERTBOT_COMPOSE_FILE" run --rm --entrypoint certbot certbot certificates || true

echo "⏰ Installing the daily renewal…"
mkdir -p ~/.deployer
RENEW=~/.deployer/renew-certificate-$CONTAINER.sh
cat > "$RENEW" <<RENEWSCRIPT
#!/bin/sh
# Renews the certificate when it's due, and restarts the app only if it changed (written by deployer)
cd "$(pwd)" || exit 1
CERT="${APP_ROOT}ssl/live/$DOMAIN/fullchain.pem"
BEFORE=\$(stat -c %Y "\$CERT" 2>/dev/null || echo 0)
DOMAIN=$DOMAIN DOMAIN_EMAIL=$DOMAIN_EMAIL CERTBOT_MODE=renew docker compose -f $CERTBOT_COMPOSE_FILE run --rm certbot
AFTER=\$(stat -c %Y "\$CERT" 2>/dev/null || echo 0)
[ "\$BEFORE" != "\$AFTER" ] && docker restart $CONTAINER
exit 0
RENEWSCRIPT
chmod +x "$RENEW"
( crontab -l 2>/dev/null | grep -vF "$RENEW" || true; echo "17 3 * * * PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin $RENEW >> /var/log/certbot-renew.log 2>&1" ) | crontab -
crontab -l | grep -F "$RENEW" | sed 's/^/  /'

echo "🔁 Restarting the app to load the certificate…"
docker restart "$CONTAINER"
echo "✅ Done"
REMOTE
