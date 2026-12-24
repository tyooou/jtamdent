# Testing and auditing

| When | Command | Time | Runs |
| --- | --- | --- | --- |
| After a coding session (and on every `git push`) | `npm run check` | ~30s | typecheck, lint, unit tests |
| Before a release | `npm run check:release` | ~4 min | everything above + env check, dependency audit, production build, E2E, accessibility |
| Before promoting a release | [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) | ~10 min | manual checks automation can't cover |

CI (`.github/workflows/ci.yml`) runs `check` and the build on every push and PR, and reports `npm audit` without blocking.

## First-time setup

```sh
npm ci
npx playwright install chromium   # browser for E2E tests
npm run hooks:install             # pre-push hook that runs `npm run check`
```

Skip the hook once with `SKIP_SIMPLE_GIT_HOOKS=1 git push`.

## What lives where

- `tests/{api,components,lib,sanity,scripts}/*.test.ts`: Vitest unit tests against a fake Sanity. No network.
- `tests/e2e/*.spec.ts`: Playwright tests against `next start` (or `E2E_BASE_URL`), in desktop and mobile viewports.
  - `smoke.spec.ts`: every page renders with no first-party console errors or failed API calls; content APIs return data from the real Sanity dataset (read only); redirects and 404s.
  - `forms.spec.ts`: contact, brochure and unsubscribe forms. **All form endpoints are mocked**, and `fixtures.ts` aborts any write request a test forgets to mock, so the suite never writes to Sanity or sends email.
  - `a11y.spec.ts`: axe WCAG 2.1 AA scan. Serious and critical violations fail; moderate ones are printed. Third-party iframe contents (Vimeo, Instagram) are skipped.
- `scripts/check-env.ts`: required environment variables are set and documented in `.env.example`.
- `scripts/release-audit.sh`: runs every step even if one fails, then writes `reports/audit-<timestamp>.md`.

## Useful commands

```sh
npm run build && npm run test:e2e        # E2E only (needs a build first)
npx playwright test forms --project=desktop
npx playwright test --ui                 # interactive runner
npx playwright show-report               # last run's HTML report, with traces for failures
```

## Lint warnings

`lint:ci` allows zero warnings. If a rule genuinely doesn't apply to a line, disable it for that line with `eslint-disable-next-line` and a comment saying why.

## Adding tests

- A new API route: add a unit test in `tests/api/` using `tests/helpers/fakeSanity.ts`, and add GET routes to `ENDPOINTS` in `smoke.spec.ts`.
- A new page: add it to `PAGES` in both `smoke.spec.ts` and `a11y.spec.ts`.
- A new route that writes or sends email: add it to `WRITE_ROUTES` in `tests/e2e/fixtures.ts`.
