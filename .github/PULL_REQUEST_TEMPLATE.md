## What does this change?

<!-- One or two sentences. Link the issue if there is one. -->

## Verification

<!-- Check what you actually ran. CI runs all of these. -->

- [ ] `pnpm typecheck`
- [ ] `pnpm lint`
- [ ] `pnpm test` (unit)
- [ ] `pnpm test:e2e` (playwright)
- [ ] `pnpm build` and `pnpm check:bundle` — initial JS still under 250 kB gzipped
- [ ] New behaviour has tests

## Constraints

- [ ] Heavy additions are lazy-loaded chunks, not initial JS
- [ ] Core editing still works offline after install
- [ ] No new backend calls or remote resources (the Cloudflare analytics beacon is the only
      exception, and it must never receive document data)
