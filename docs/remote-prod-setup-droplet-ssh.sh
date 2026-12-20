#!/usr/bin/env bash
# display: Set up droplet SSH key
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Create ~/.ssh/do_<ip> and install it on the droplet (asks for the root password once)
set -euo pipefail
cd "$(dirname "$0")/.."  # run from the folder with package.json

HOST="157.230.24.234"
SSH_USER="root"
KEY="$HOME/.ssh/do_157_230_24_234"
APP_DIR="MuSemantiQ-docs"          # repository checkout on the server (relative to ~)
BRANCH="main"

SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)

KEY_COMMENT="deployer prod $HOST"

if [ ! -f "$KEY" ]; then
  echo "🔑 Creating ${KEY}…"
  mkdir -p "$(dirname "$KEY")" && chmod 700 "$(dirname "$KEY")"
  ssh-keygen -q -t ed25519 -N "" -C "$KEY_COMMENT" -f "$KEY"
fi

if ssh "${SSH_OPTS[@]}" -o BatchMode=yes -o ConnectTimeout=15 "$SSH_USER@$HOST" true 2>/dev/null; then
  echo "✅ The key already works for $SSH_USER@$HOST"
  exit 0
fi

# The root password is used once, to install the key. The deployer passes it in
# DEPLOYER_SSH_PASSWORD (never stored); from a terminal, ssh just asks for it.
if [ -n "${DEPLOYER_SSH_PASSWORD:-}" ]; then
  ASKPASS="$(mktemp)"
  trap 'rm -f "$ASKPASS"' EXIT
  printf '#!/bin/sh\nprintf "%%s\\n" "$DEPLOYER_SSH_PASSWORD"\n' > "$ASKPASS"
  chmod 700 "$ASKPASS"
  export SSH_ASKPASS="$ASKPASS" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}"
fi

echo "📤 Installing the public key on $SSH_USER@$HOST (password login, once)…"
ssh -o StrictHostKeyChecking=accept-new -o PubkeyAuthentication=no \
  -o PreferredAuthentications=password,keyboard-interactive -o NumberOfPasswordPrompts=1 \
  "$SSH_USER@$HOST" 'umask 077; mkdir -p ~/.ssh; touch ~/.ssh/authorized_keys; key="$(cat)"; grep -qxF "$key" ~/.ssh/authorized_keys || echo "$key" >> ~/.ssh/authorized_keys' < "$KEY.pub"

if ssh "${SSH_OPTS[@]}" -o BatchMode=yes "$SSH_USER@$HOST" 'echo "Logged in to $(hostname) with the key"'; then
  echo "✅ Done: scripts now log in with $KEY"
else
  echo "✖ The key was sent but key login still fails" >&2
  exit 1
fi
