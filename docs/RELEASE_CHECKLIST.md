# Release checklist

Run these in order. Steps 1 and 2 are automated; step 3 covers what automation can't check.

## 1. Automated audit (local)

```sh
npm run check:release
```

Writes a summary to `reports/audit-<timestamp>.md`. Every row must be ✅. For failures, open the linked log or run `npx playwright show-report`.

## 2. Automated audit against the Vercel preview

Push the branch, wait for the Vercel preview deployment, then:

```sh
E2E_BASE_URL=https://<preview-url>.vercel.app npm run check:release
```

This runs the same E2E, form and accessibility tests against the real deployment and its production environment variables.

## 3. Manual checks on the preview

**Environment**
- [ ] `vercel env ls production` lists `NEXT_PUBLIC_SANITY_PROJECT_ID`, `SANITY_API_WRITE_TOKEN`, `GMAIL_USER` and `GMAIL_PASS`.

**Forms with real side effects** (the automated tests mock these)
- [ ] Contact form: submit a message and confirm it arrives at info@jtamdent.com.au.
- [ ] Brochure sign-up: submit a test address and confirm the notification email arrives and a Subscriber document appears in `/studio`. Delete the test document afterwards.
- [ ] Unsubscribe: submit the same test address and confirm both emails arrive. Delete the test Unsubscribe document afterwards.

**Content**
- [ ] Log in to `/studio`, edit some text (for example About), publish, and confirm the change appears on the site. Revert it.
- [ ] Home page metrics, recent works and Instagram feed all show content.

**Devices**
- [ ] iPhone Safari: the landing video autoplays and loops, navigation works, and the photo grid opens photos.
- [ ] Desktop Safari or Firefox: quick pass over every page.

**Performance**
- [ ] Lighthouse (Chrome DevTools → Lighthouse, mobile) on `/` and `/photography`: Performance ≥ 80, Accessibility ≥ 90, no red items under Best Practices.

## 4. Promote

- [ ] Merge to `main` / promote the preview in Vercel.
- [ ] Load https://www.jtamdent.com.au on your phone after the deploy finishes.
