#!/usr/bin/env bash
# Pushes this project to GitHub and opens the one-click Render deploy page.
cd "$(dirname "$0")" || exit 1
command -v git >/dev/null 2>&1 || { echo "Git is required: https://git-scm.com/downloads"; exit 1; }

[ -d .git ] || git init -q -b main
git add -A
git -c user.name="${GIT_AUTHOR_NAME:-$(git config user.name || echo Pulse)}" -c user.email="${GIT_AUTHOR_EMAIL:-$(git config user.email || echo pulse@example.com)}" commit -q -m "Pulse social app" 2>/dev/null || true

REPO=""
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  echo "Creating a public GitHub repo with your GitHub login..."
  gh repo create pulse-social --public --source=. --push 2>&1 | tail -3
  REPO=$(gh repo view --json url -q .url 2>/dev/null)
else
  echo
  echo "1) Open https://github.com/new  2) name it pulse-social, keep it Public, do NOT add a README  3) click Create"
  read -r -p "Paste the repository URL here (e.g. https://github.com/you/pulse-social): " REPO
  REPO="${REPO%.git}"
  git remote remove origin 2>/dev/null
  git remote add origin "$REPO.git"
  git push -u origin main || { echo "Push failed - check the URL and that you are logged in to GitHub."; exit 1; }
fi

echo
echo "Done! Code is at: $REPO"
DEPLOY="https://render.com/deploy?repo=$REPO"
echo "Next: open  $DEPLOY"
echo "On that page paste your MONGODB_URI and click Deploy."
(command -v open >/dev/null && open "$DEPLOY") || (command -v xdg-open >/dev/null && xdg-open "$DEPLOY") || true
