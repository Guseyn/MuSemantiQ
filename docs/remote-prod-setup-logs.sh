#!/usr/bin/env bash
# display: Set up log file
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Create output.log on the server (the compose file mounts it into the container)
set -euo pipefail
cd "$(dirname "$0")/.."  # run from the folder with package.json

HOST="157.230.24.234"
SSH_USER="root"
KEY="$HOME/.ssh/do_157_230_24_234"
APP_DIR="MuSemantiQ-docs"          # repository checkout on the server (relative to ~)
BRANCH="main"

SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)

ssh "${SSH_OPTS[@]}" "$SSH_USER@$HOST" "APP_DIR='MuSemantiQ-docs' WORK_DIR='' bash -s" <<'REMOTE'
set -euo pipefail
cd ~ && cd "$APP_DIR"
touch output.log
echo "✓ $(pwd)/output.log"
echo "ℹ The app writes to it after the next rebuild (Rebuild and run app), once the compose file mounts it."
REMOTE
