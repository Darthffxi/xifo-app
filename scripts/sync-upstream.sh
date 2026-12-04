#!/usr/bin/env bash
# Pull Hurami89/main under the personal Crystal Boy layer, bump a personal build number, and push.
# Branch layout:
#   main     — mirror of upstream (force-updated)
#   personal — upstream + your Crystal Boy commits
set -euo pipefail
cd "$(dirname "$0")/.."

UPSTREAM_REMOTE="${UPSTREAM_REMOTE:-upstream}"
UPSTREAM_BRANCH="${UPSTREAM_BRANCH:-main}"
PERSONAL_BRANCH="${PERSONAL_BRANCH:-personal}"
ORIGIN_REMOTE="${ORIGIN_REMOTE:-origin}"

if ! git remote get-url "$UPSTREAM_REMOTE" >/dev/null 2>&1; then
  git remote add "$UPSTREAM_REMOTE" https://github.com/Hurami89/xifo-app.git
fi

git fetch "$UPSTREAM_REMOTE" "$UPSTREAM_BRANCH"
git fetch "$ORIGIN_REMOTE" || true

BEFORE_UPSTREAM=$(git rev-parse "$UPSTREAM_REMOTE/$UPSTREAM_BRANCH")
BEFORE_PERSONAL=$(git rev-parse "$ORIGIN_REMOTE/$PERSONAL_BRANCH" 2>/dev/null || echo "")

# Keep origin/main identical to upstream so the fork stays aligned.
git checkout -B main "$UPSTREAM_REMOTE/$UPSTREAM_BRANCH"
git push "$ORIGIN_REMOTE" main --force-with-lease || git push "$ORIGIN_REMOTE" main --force
# GitHub only lists workflows from the default branch (main). Keep sync automation there.
bash scripts/preserve-personal-automation.sh
git push "$ORIGIN_REMOTE" main --force-with-lease || git push "$ORIGIN_REMOTE" main --force

git checkout -B "$PERSONAL_BRANCH" "$ORIGIN_REMOTE/$PERSONAL_BRANCH" 2>/dev/null \
  || git checkout -B "$PERSONAL_BRANCH"

if ! git rebase "$UPSTREAM_REMOTE/$UPSTREAM_BRANCH"; then
  echo "Rebase conflict on $PERSONAL_BRANCH — resolve, then: git add -A && git rebase --continue" >&2
  exit 1
fi

AFTER=$(git rev-parse HEAD)
CHANGED=0
if [[ "$AFTER" != "$BEFORE_PERSONAL" || "$BEFORE_PERSONAL" == "" ]]; then
  CHANGED=1
fi
# Also refresh when upstream moved even if rebase produced the same tree hash somehow.
PREV_BASE=$(git merge-base "$BEFORE_PERSONAL" "$BEFORE_UPSTREAM" 2>/dev/null || true)
if [[ -n "$BEFORE_PERSONAL" && "$PREV_BASE" != "$BEFORE_UPSTREAM" ]]; then
  CHANGED=1
fi

if [[ "$CHANGED" -eq 1 ]]; then
  python3 scripts/bump-personal-version.py
  git add app.json
  if ! git diff --cached --quiet; then
    git -c user.name="${GIT_AUTHOR_NAME:-Barry Hill}" -c user.email="${GIT_AUTHOR_EMAIL:-blhill0000@gmail.com}" \
      commit -m "personal: bump build after upstream sync"
  fi
fi

git push "$ORIGIN_REMOTE" "$PERSONAL_BRANCH" --force-with-lease || git push "$ORIGIN_REMOTE" "$PERSONAL_BRANCH" --force

if [[ "$CHANGED" -eq 1 ]]; then
  TAG="v$(node -p "require('./app.json').expo.version")"
  git tag -f "$TAG"
  git push "$ORIGIN_REMOTE" "$TAG" --force
  echo "Synced. Tag $TAG on $PERSONAL_BRANCH — Release workflow (or local build) publishes the APK."
else
  echo "Already up to date with upstream; no new personal build."
fi
