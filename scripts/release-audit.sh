#!/usr/bin/env bash
# Pre-release audit: runs every automated check, keeps going past failures, and writes a
# summary to reports/audit-<timestamp>.md. Exits non-zero if any step failed.
#
#   npm run check:release                      # against a local production build
#   E2E_BASE_URL=https://<preview>.vercel.app npm run check:release   # against a deployment
set -uo pipefail
cd "$(dirname "$0")/.."

stamp="$(date +%Y-%m-%d-%H%M)"
mkdir -p reports
report="reports/audit-$stamp.md"
log_dir="reports/logs-$stamp"
mkdir -p "$log_dir"

failed=0
rows=()

step() {
  local name="$1"; shift
  local log="$log_dir/$(echo "$name" | tr 'A-Z' 'a-z' | tr -cs 'a-z0-9' '-' | sed 's/-$//').log"
  printf '\n\033[1m▶ %s\033[0m\n' "$name"
  local start=$SECONDS
  if "$@" 2>&1 | tee "$log"; then
    rows+=("| ✅ | $name | $((SECONDS - start))s | |")
  else
    failed=1
    rows+=("| ❌ | $name | $((SECONDS - start))s | [log]($(basename "$log_dir")/$(basename "$log")) |")
  fi
}

step "Environment"        npm run -s check:env
step "Typecheck"          npm run -s typecheck
step "Lint"               npm run -s lint:ci
step "Unit tests"         npm run -s test
step "Dependency audit"   npm audit --omit=dev --audit-level=high
if [[ -z "${E2E_BASE_URL:-}" ]]; then
  step "Production build" npm run -s build
fi
step "E2E, forms, a11y"   npx playwright test

{
  echo "# Release audit: $stamp"
  echo
  echo "- Commit: \`$(git rev-parse --short HEAD)\` on \`$(git branch --show-current)\`$( [[ -n "$(git status --porcelain)" ]] && echo " (uncommitted changes)")"
  echo "- Target: ${E2E_BASE_URL:-local production build}"
  echo
  echo "| | Step | Time | |"
  echo "|---|---|---|---|"
  printf '%s\n' "${rows[@]}"
  echo
  echo "Playwright report: \`npx playwright show-report\`"
  echo
  echo "Next: work through docs/RELEASE_CHECKLIST.md on the Vercel preview."
} > "$report"

printf '\n'
cat "$report"
printf '\nSaved to %s\n' "$report"
exit $failed
