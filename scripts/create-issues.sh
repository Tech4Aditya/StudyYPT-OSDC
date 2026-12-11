#!/usr/bin/env bash
# Creates labels and starter issues for the repo using the GitHub CLI (gh).
# Safe to re-run: existing labels are updated and issues with the same title are skipped.
#
# Usage:
#   gh auth login                      # once
#   bash scripts/create-issues.sh      # auto-detects repo from current git remote
#   REPO=Tech4Aditya/StudyYPT bash scripts/create-issues.sh
#   DRY_RUN=1 bash scripts/create-issues.sh   # print only, create nothing
set -euo pipefail

DRY_RUN="${DRY_RUN:-0}"

if [[ "$DRY_RUN" != "1" ]]; then
  command -v gh >/dev/null || { echo "Install GitHub CLI: https://cli.github.com"; exit 1; }
  gh auth status >/dev/null 2>&1 || { echo "Run: gh auth login"; exit 1; }
  REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
  EXISTING="$(gh issue list -R "$REPO" --state all --limit 500 --json title -q '.[].title')"
else
  REPO="${REPO:-DRY/RUN}"
  EXISTING=""
fi
echo "Repo: $REPO (dry run: $DRY_RUN)"

label() { # name color description
  if [[ "$DRY_RUN" == "1" ]]; then echo "[label] $1"; return; fi
  gh label create "$1" -R "$REPO" --color "$2" --description "$3" --force >/dev/null
}

issue() { # title labels(comma-separated); body on stdin
  local title="$1" labels="$2" body
  body="$(cat)"
  if grep -Fxq -- "$title" <<<"$EXISTING"; then echo "[skip]   $title"; return; fi
  if [[ "$DRY_RUN" == "1" ]]; then echo "[issue]  $title  ($labels)"; return; fi
  gh issue create -R "$REPO" --title "$title" --label "$labels" --body "$body" >/dev/null
  echo "[created] $title"
}

label "good first issue" 7057ff "Good for newcomers"
label "help wanted"      008672 "Extra attention is needed"
label "refactor"         fbca04 "Code structure, no behaviour change"
label "security"         d73a4a "Security hardening"
label "tooling"          0e8a16 "Lint, CI, build"
label "accessibility"    1d76db "a11y improvements"
label "documentation"    0075ca "Docs and examples"
label "testing"          c5def5 "Tests and test infra"
label "enhancement"      a2eeef "New feature or improvement"

issue "Split js/main.js into focused modules" "refactor,help wanted" <<'EOF'
`js/main.js` is ~2000 lines and mixes auth, Firestore access, state, rendering and social features.

**Goal:** split into modules (e.g. `state.js`, `auth.js`, `tasks.js`, `social.js`, `ui/*.js`) with no behaviour change.

**Notes**
- Shared mutable globals (`userData`, `db`, `auth`) need a `state.js` with getters/setters first.
- Do it in small PRs, one module per PR.
- Manually test login, tasks, leagues, shop and social before opening each PR.
EOF

issue "Add firestore.rules and document the security model" "security,help wanted" <<'EOF'
There are no committed Firestore security rules. Add `firestore.rules` so that:
- a user can read/write only their own `artifacts/{appId}/users/{uid}/**`
- public profiles are readable by signed-in users but writable only by their owner
- friend requests can only be created by the sender and modified by the receiver

Document the rules in `docs/security.md`. Test with the Firebase Emulator.
EOF

issue "Enable Firebase App Check" "security,help wanted" <<'EOF'
Add App Check (reCAPTCHA v3) so only the real app can talk to Firebase. Document the setup for contributors and keep it optional for local development.
EOF

issue "Add ESLint + Prettier and a CI lint workflow" "tooling,good first issue" <<'EOF'
- Add `package.json`, `.eslintrc`, `.prettierrc`.
- Add `.github/workflows/lint.yml` that runs ESLint on `js/**` for every PR.
- Fix any real `no-undef` / `no-unused-vars` findings, but do not reformat unrelated code.
EOF

issue "Replace third-party placeholder avatars and background with local assets" "enhancement,good first issue" <<'EOF'
Avatars use `placehold.co` and the animated background loads images from `script-tutorials.com`. If those go down the UI breaks.

Replace them with local files in `assets/` (or CSS/SVG) and update `js/constants.js` and `css/style.css`.
EOF

issue "Accessibility pass: keyboard navigation, labels, contrast" "accessibility,good first issue" <<'EOF'
- Every interactive element reachable and usable with the keyboard
- Visible focus styles
- `aria-label` on icon-only buttons
- Modals trap focus and close on Escape
- Check colour contrast of the neon theme text (WCAG AA)
EOF

issue "Mobile responsive audit" "enhancement,good first issue" <<'EOF'
Test at 360px, 768px and 1024px widths. List broken layouts in the issue comments, then fix them (one PR per page: dashboard, tasks, leagues, shop, social). Attach screenshots.
EOF

issue "Extract XP / league / achievement logic into pure functions with tests" "testing,help wanted" <<'EOF'
Move logic like league calculation, level/XP maths and achievement checks out of DOM/Firestore code into pure functions, then add unit tests (Vitest or Node's built-in test runner) and a CI workflow.
EOF

issue "Add PWA manifest and offline shell" "enhancement,help wanted" <<'EOF'
Add `manifest.webmanifest`, icons and a service worker caching the app shell so StudyYPT is installable on phones.
EOF

issue "Docs: screenshots, architecture overview and Firebase data model" "documentation,good first issue" <<'EOF'
Add to the README: screenshots/GIF, a short architecture diagram, and a `docs/data-model.md` describing the Firestore collections (`artifacts/{appId}/users/...`, `public/data/profiles`, friend requests).
EOF

echo "Done."
