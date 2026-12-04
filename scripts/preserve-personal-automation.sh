#!/usr/bin/env bash
# Called after main is reset to upstream: restore sync workflow/scripts onto main.
set -euo pipefail
cd "$(dirname "$0")/.."
git checkout personal -- .github/workflows/sync-upstream.yml scripts/sync-upstream.sh scripts/bump-personal-version.py scripts/preserve-personal-automation.sh 2>/dev/null || true
if ! git diff --cached --quiet 2>/dev/null; then
  git add .github/workflows/sync-upstream.yml scripts/sync-upstream.sh scripts/bump-personal-version.py scripts/preserve-personal-automation.sh
fi
if [[ -n "$(git status --porcelain .github/workflows/sync-upstream.yml scripts/)" ]]; then
  git add .github/workflows/sync-upstream.yml scripts/sync-upstream.sh scripts/bump-personal-version.py scripts/preserve-personal-automation.sh
  git -c user.name="${GIT_AUTHOR_NAME:-Barry Hill}" -c user.email="${GIT_AUTHOR_EMAIL:-blhill0000@gmail.com}" \
    commit -m "personal: keep sync-upstream workflow on main for Actions"
fi
