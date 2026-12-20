#!/usr/bin/env bash
# display: Set up GitHub deploy key
# generated-by: deployer (environment "prod"); regenerate it on the deployer's Setup page.
# Deploy key on the server, then clone or update the repository
set -euo pipefail
cd "$(dirname "$0")/.."  # run from the folder with package.json

HOST="157.230.24.234"
SSH_USER="root"
KEY="$HOME/.ssh/do_157_230_24_234"
APP_DIR="MuSemantiQ-docs"          # repository checkout on the server (relative to ~)
BRANCH="main"

SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)

REPO_PATH="Guseyn/MuSemantiQ"
ssh "${SSH_OPTS[@]}" "$SSH_USER@$HOST" "APP_DIR='MuSemantiQ-docs' BRANCH='main' REPO_PATH='Guseyn/MuSemantiQ' ALIAS='github.com-musemantiq' KEY_NAME='musemantiq_deploy_key' GITHUB_FP='SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU' bash -s" <<'REMOTE'
set -euo pipefail
cd ~

if ! command -v git >/dev/null; then
  echo "📦 Installing git…"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq && apt-get install -y -qq git >/dev/null
fi
echo "✓ $(git --version)"

mkdir -p ~/.ssh && chmod 700 ~/.ssh
if [ ! -f ~/.ssh/"$KEY_NAME" ]; then
  echo "🔑 Creating the deploy key ~/.ssh/${KEY_NAME}…"
  ssh-keygen -q -t ed25519 -N '' -C "$KEY_NAME@$(hostname)" -f ~/.ssh/"$KEY_NAME"
fi

# A host alias, so this key is used only for this repository
touch ~/.ssh/config && chmod 600 ~/.ssh/config
awk -v a="$ALIAS" '$0 == "# >>> " a " >>>" {skip=1} !skip {print} $0 == "# <<< " a " <<<" {skip=0}' ~/.ssh/config > ~/.ssh/config.tmp
cat >> ~/.ssh/config.tmp <<SSHCONFIG
# >>> $ALIAS >>>
Host $ALIAS
  HostName github.com
  User git
  IdentityFile ~/.ssh/$KEY_NAME
  IdentitiesOnly yes
# <<< $ALIAS <<<
SSHCONFIG
mv ~/.ssh/config.tmp ~/.ssh/config

if ! ssh-keygen -F github.com >/dev/null 2>&1; then
  ssh-keyscan -t ed25519 github.com 2>/dev/null > /tmp/github_host_key
  if ssh-keygen -lf /tmp/github_host_key | grep -qF "$GITHUB_FP"; then
    cat /tmp/github_host_key >> ~/.ssh/known_hosts
  else
    echo "✖ github.com's host key doesn't match GitHub's published fingerprint" >&2
    exit 1
  fi
fi

echo "@@PUBKEY $(cat ~/.ssh/$KEY_NAME.pub)"
if ! git ls-remote "git@$ALIAS:$REPO_PATH.git" >/dev/null 2>&1; then
  echo "⚠ GitHub doesn't accept this key yet. Add the key above as a deploy key (read-only):"
  echo "   https://github.com/$REPO_PATH/settings/keys/new"
  echo "   Then run this script again."
  exit 3
fi
echo "@@ACCESS ok"

if git -C "$APP_DIR" rev-parse --git-dir >/dev/null 2>&1; then
  echo "🔄 $APP_DIR exists: fetching ${BRANCH}…"
  cd "$APP_DIR"
  git remote set-url origin "git@$ALIAS:$REPO_PATH.git"
else
  echo "📥 Cloning into ~/${APP_DIR}…"
  mkdir -p "$APP_DIR" && cd "$APP_DIR"
  git init -q
  git remote add origin "git@$ALIAS:$REPO_PATH.git"
fi
git fetch -q origin "$BRANCH"
git checkout -q -f -B "$BRANCH" "origin/$BRANCH"
echo "@@CHECKOUT $(git log -1 --format='%h %s')"
echo "✅ Done"
REMOTE
