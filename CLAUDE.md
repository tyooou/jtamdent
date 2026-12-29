# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Portfolio site for a dental photographer/videographer (www.jtamdent.com.au). Next.js 16 App Router + React 19 + Tailwind 4, content in Sanity, deployed on Vercel. `README.md` is written for the site owner (a non-developer) explaining how to edit content in Studio; keep developer notes out of it (they go in `docs/`).

## Commands

```sh
npm run dev                 # dev server
npm run check               # typecheck + lint (zero warnings) + unit tests; also the pre-push hook
npm run check:release       # full pre-release audit → reports/audit-<timestamp>.md (see docs/TESTING.md)
npm test                    # Vitest unit tests
npx vitest run tests/api/forms.test.ts -t "contact"     # single file / test name
npm run build && npm run test:e2e                       # Playwright (needs a build; runs `next start` on :3100)
npx playwright test forms --project=desktop -g "unsubscribe"
E2E_BASE_URL=https://<preview>.vercel.app npx playwright test   # against a deployment
npm run migrate:payload -- --dry-run                    # one-off Payload/Supabase → Sanity migration
```

`lint:ci` allows zero warnings. If a rule genuinely doesn't apply, use a line-level `eslint-disable-next-line` with a comment explaining why. Release steps that need a human are in `docs/RELEASE_CHECKLIST.md`.

## Architecture

**Two route groups with separate root layouts.** `src/app/(frontend)` is the public site; `src/app/(studio)/studio/[[...tool]]` embeds Sanity Studio (`sanity.config.ts`, basePath `/studio`). `/admin` redirects to `/studio` (`next.config.ts`) because the site previously used Payload CMS.

**Data flow: client components → `/api/*` route handlers → Sanity.** Pages are client components that `fetch("/api/...")` in effects; nothing fetches Sanity directly from a page, so CMS content isn't in the server-rendered HTML. Each route in `src/app/api/` runs a GROQ query from `src/sanity/lib/queries.ts` whose projection reshapes documents into the flat JSON shape the components expect (`id`, `url`, `width`, …). That shape was kept from the Payload era, so list endpoints return Payload-style pagination (`docs`, `totalDocs`, `hasNextPage`, …) via `src/lib/pagination.ts` and accept `page`/`limit`. Sort order is fixed in each GROQ query; the `sort=` params the components send are ignored. The dataset is private, so the read client uses a token, and token reads bypass Sanity's CDN. Successful GET responses therefore go through `cachedJson()` (`src/lib/http.ts`), which lets Vercel's CDN cache them (`s-maxage=60, stale-while-revalidate=600`). Studio edits show up within about a minute. Error responses must not use it.

**Media by type:**
- Photos are Sanity image assets. The raw asset URL is the full-size original (often 3–5 MB), so never put it in an `<img>`. `PhotoGrid` builds resized `src`/`srcSet` URLs with `src/lib/sanityImage.ts`, which uses Sanity's image pipeline (`?w=&q=&fit=max&auto=format`).
- Recent works use a `file` field that holds an image or a video; components branch on `mimeType`. Images go through `next/image`.
- Videography items are Vimeo URLs. `src/lib/vimeo.ts` holds the shared URL pattern (the schema re-exports it), the embed URL builder, and an oEmbed thumbnail lookup. That lookup runs in `/api/videos`, is cached for a day and returns null on failure. `VideoGrid` shows the thumbnail with a play button and mounts the Vimeo iframe only on click.
- The Instagram section is a third-party EmbedSocial script.
- Share metadata (Open Graph and Twitter) is set in `metadata` in the frontend layout, using `metadataBase` and `public/og-image.jpg` (1200×630).

**Built-in fallbacks:** `AboutSection` and the metrics (`useMetrics`) render hardcoded content when Sanity returns nothing. The About slot is `TeamSection` (`teamMember` documents, `/api/team`), which renders `AboutSection` until a team member with a photo is published. The About defaults live in `src/sanity/defaults.ts`, which the schema imports for its initial values. Keep it free of `sanity` imports so it doesn't pull Studio code into the site bundle. An empty or unreachable dataset therefore still renders a plausible page, so "renders" doesn't mean "reads from Sanity".

**Two Sanity clients** (`src/sanity/lib/client.ts`), server-only: `readClient` (published perspective; uses the CDN unless a token is set) and `writeClient` (needs `SANITY_API_WRITE_TOKEN`). Writes happen only in `/api/email` (brochure sign-ups → `subscriber`) and `/api/unsubscribe` (→ `unsubscribe`). Sanity has no unique constraints, so these use a deterministic `_id` from a hash of the normalized email (`emailDocumentId` in `src/lib/email.ts`): `createIfNotExists` makes sign-ups idempotent, and a 409 from `create` means "already unsubscribed". `/api/contact` only sends email (nodemailer via Gmail; notifications go to `info@jtamdent.com.au`).

**Schema** lives in `src/sanity/schemaTypes/`. `about` and `profile` are singletons (fixed document IDs, wired up in `src/sanity/structure.ts` and filtered from "create" menus/actions in `sanity.config.ts` via `SINGLETON_TYPES`). When adding a field, update the schema, the GROQ projection, and the component that consumes the JSON.

**Landing video:**
- It's mounted once in the frontend layout (`PersistentLandingVideo`) and hidden on non-home routes, so it keeps playing across client-side navigation. It doesn't fetch or render the `<video>` until the home page has been shown once (`hasBeenActive`), so visitors who land on another page don't download it.
- `LandingVideo` caches the video URL in `localStorage` under a versioned key and refreshes it in the background.
- It renders the headline (`Slogan`) bottom-left over the video. The brochure sign-up form was removed from it; `/api/email` remains but no page posts to it.
- While the video loads, it shows a full-screen splash and hides the navbar via the `landing-loading` body class in `globals.css`.

**Shared frontend pieces** (under `src/app/(frontend)/`):
- `hooks/useMetrics.ts`: the metrics from `/api/metrics`, starting from (and falling back to) `DEFAULT_METRICS`. Used by `LandingMetrics`, stacked over the right of the landing video (lg and up) with the headline's parallax, which fade in and count up one after another once the splash has gone.
- `hooks/usePagedMedia.ts`: fetches every page of a list endpoint, cached for the visit (`null` while loading), plus `filterByCategory`. Used by `PhotoGrid` and `VideoGrid`.
- `components/GlassImage.tsx`: `GlassImage` (a `next/image`) and `GlassSurface` (any children, used for the Recent Work videos) add a glass edge light: a 1px bottom highlight, a glow and a faint top edge, styled by `.glass-*` in `globals.css`. With a mouse, the light springs towards the pointer by writing `--light-x`/`--light-y` straight to the wrapper (no re-renders). The overlays are `z-30` with no stacking context on the wrapper, so they sit above a card's own text overlays; those need `pointer-events: none` for the wrapper to see the pointer.
- `components/GlassTextReveal.tsx`: dimmed text lit by a glint as it scrolls into view (or once, `mode="once"`), used for the Recent Work slogan. One gradient on an inline span with `background-clip: text` (`.glass-text-reveal` in `globals.css`); the span must stay inline, or the glint stops running line by line. Progress is a motion value turned straight into the gradient. Reduced motion is handled in CSS, so server and client render the same.
- `components/Lightbox.tsx`: the full-screen viewer for photos (Recent Work cards don't open it). It handles backdrop click and Escape/arrow keys, and locks page scrolling.
- `lib/dom.ts`: `protectImage` (spread onto portfolio images to block right-click and drag) and `scrollToSection(id)`. The navbar offset for that scroll comes from `scroll-mt-*` classes on the target sections, not from JavaScript.

- Navbar glass is two `@ybouane/liquidglass` instances: `hooks/useLiquidGlass.ts` (the bar; root = the page's outer `<div>`) and `hooks/usePillGlass.ts` (each button, at the top of the home page; root = the `<nav>`). The library only refracts its root's children and the landing video is outside the page, so `usePillGlass` repaints the video behind the bar into a hidden canvas each frame, and the compact bar does the same over the hero (`nav-bar-mirror`, via `useLiquidGlass`'s `live` option); both use `lib/landingMirror.ts` and need `crossOrigin` on the landing video. The glass draws live `img`/`video`/`canvas` elements and then a snapshot of the rest on top, so nothing opaque may sit behind media (a skeleton or `bg-black` would cover it in the glass). Cross-origin iframes (Vimeo players, the EmbedSocial feed) can't be shown in the glass. Every cross-origin `img`/`video` needs `crossOrigin="anonymous"`, including `next/image` with an SVG source (Next serves SVGs unoptimised, straight from Sanity): one tainted element makes Safari throw `SecurityError` on every glass render. The bar switches to the menu button below 1024px (`MOBILE_BREAKPOINT` and the `lg:` classes in `NavigationBar`), because six buttons need about 910px; `MediaFilters`' sticky `top` follows the bar's height at the same breakpoint. Navbar buttons must stay direct children of `<nav>`, and CSS inside them must not rely on `:first-child`/`:nth-child` (the library inserts a canvas).
- `MediaFilters` (photography/videography) is a third instance via `useLiquidGlass`: once stuck below the navbar it becomes a glass capsule. Its root is the `MediaSection` wrapper, so it must stay a direct child of it.
- `components/ServicesSection.tsx`: the black Services block. It has two columns: service cards on the left and photos on the right (on mobile the photo sits above the cards). Hovering a card (or tapping or focusing it) makes it current: it opens to show its description and the photo column cross-fades to its photo. It uses `onMouseEnter`, not pointer events, so a finger scrolling past doesn't open every card it crosses. It sets `data-nav-dark`, which turns the navbar logo white while the logo is over it (`logoOverDark` in `NavigationBar`). Over such a section the compact bar also gets a dark veil (`data-over-dark`). Any other dark section should set it too. Don't make content in a dark section sticky: the glass snapshot draws sticky content where it would sit unpinned.
- `components/SmoothScroll.tsx` + `lib/smoothScroll.ts`: Lenis eased wheel scrolling, mounted in the layout (off with reduced motion; touch stays native). It drives the real window scroll, so scroll listeners still work. Scroll programmatically with `scrollToSection` (it goes through Lenis), and pause it with `pauseSmoothScroll()` for overlays: `overflow: hidden` alone doesn't stop it.

Use `next/link` for internal links. A plain `<a href>` reloads the page and restarts the persistent video.

**Email:** `src/lib/email.ts` has the shared helpers: `normalizeEmail`, `isValidEmail`, `createGmailTransport` and `NOTIFY_ADDRESS`. All three form routes use them.

**Payload migration** (`scripts/payload-migration.ts`, run by `scripts/migrate-from-payload.ts`): a one-off, re-runnable copy from the old Payload CMS (Supabase Postgres + S3) into Sanity. Documents get deterministic IDs, so a re-run skips what already exists unless `--overwrite` is passed. The logic lives in a module separate from the CLI so `tests/scripts/` can test it with fakes.

## Tests

- **Unit (Vitest, `tests/**/*.test.ts(x)`)**: no network. `tests/helpers/fixtures.ts` (`buildDataset`) is the shared sample dataset. `tests/helpers/fakeSanity.ts` replaces `@sanity/client` with an in-memory dataset that evaluates the *real* GROQ queries via `groq-js` (drafts hidden, 409 on duplicate create); tests `vi.mock("@/sanity/lib/client", ...)` to return it, mock `nodemailer`, and stub global `fetch` wherever a route calls out (Vimeo oEmbed in `tests/api/content.test.ts`). Component tests (`// @vitest-environment jsdom`) use `tests/helpers/routeFetch.ts`, which routes `fetch("/api/...")` to the real route handlers.
- **E2E (Playwright, `tests/e2e/*.spec.ts`)**: reads the real Sanity dataset via `.env.local`. Import `test`/`visit` from `tests/e2e/fixtures.ts`, not `@playwright/test`: the fixture aborts any request to `WRITE_ROUTES` that a test hasn't mocked (so E2E never writes to Sanity or sends email) and collects first-party console/API errors. Use `visit()` rather than `page.goto()`: it waits for `/api` requests instead of the load event, which Vimeo/Instagram iframes stall. New pages go in `PAGES` in `smoke.spec.ts` and `a11y.spec.ts`; new GET routes in `ENDPOINTS`; new write routes in `WRITE_ROUTES`.
- Fixture callbacks name the Playwright `use` parameter `provide`, because the React hooks lint rule flags a function named `use`.

## Environment

Required: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `SANITY_API_WRITE_TOKEN`, `GMAIL_USER`, `GMAIL_PASS` (`npm run check:env` verifies them and that they're in `.env.example`). Optional: `NEXT_PUBLIC_SANITY_DATASET` (default `production`), `SANITY_API_READ_TOKEN` (falls back to the write token). The build succeeds without any of them. Vercel installs with `npm ci`, so keep `package-lock.json` in sync.

## Dependencies

`package.json` `overrides` pin `js-yaml` (3.x) and `smol-toml` inside `@vercel/frameworks` (pulled in by the Sanity CLI) to patched versions; js-yaml must stay on 3.x because that package calls `safeLoad`. Don't run `npm audit fix --force`: it proposes downgrading `sanity` to 5.x. `patch-package` is a devDependency only because `@ybouane/liquidglass` 1.0.3 ships a `postinstall: patch-package` script without depending on it; Vercel's `npm ci` runs it and fails without the package (local npm 12 skips unapproved install scripts, so it only breaks there). It finds no patches and exits cleanly. Remove it once the library drops that script. Glass instances must be torn down with `destroyGlass` (`hooks/useLiquidGlass.ts`), which also frees the WebGL context the library leaves alive.
