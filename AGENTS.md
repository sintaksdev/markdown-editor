# Agent Instructions

This repository owns the standalone Markdown and HTML editor for `sintaks.dev`, served at
`markdown.ai.id`. It is a static, local-first PWA: no backend, no accounts. The only outbound
telemetry is Cloudflare Web Analytics, a cookieless page-view beacon injected at the CDN edge
rather than by this repository. Never send document content, file names, or linked-document URLs to
it; the `?url=` parameter is stripped from the address bar before any script reads the location.

## Product direction

- Keep the app fast and small. Initial JS must stay under 250 kB gzipped (`pnpm check:bundle`);
  rich-text, highlighting, diff, and conversion code must stay in lazy chunks.
- Optimize for AI-generated content: messy Markdown, whole-response code fences, and full HTML
  documents (`<head>`, `<title>`, `<style>` preserved while `<body>` is edited).
- Desktop and mobile are both first-class: desktop defaults to split source + rich text, mobile to
  source mode with a segmented switcher.
- Use the approved brand anchors: blue `#0062e1`, white, and near-black `#14181f`. Tokens live in
  `src/styles/tokens.css`; no raw hex in components.
- The logo is the exception: it keeps the official `sintaks-logo.svg` geometry and its `#0052be`
  anchors through `--logo-*` tokens. Do not redraw it; change `scripts/generate-logo.mjs` and run
  `pnpm logo`. Install icons and the favicon come from the site assets: `pnpm icons` regenerates the
  PNGs, and `public/favicon.svg` is copied from sintaks.dev unchanged.

## Architecture rules

- One canonical string per document (`DocumentRecord.content` + `type`). Never persist editor
  JSON or DOM state as the source of truth.
- Content updates carry an origin (`source` | `rich` | `external`); an editor must never re-apply
  its own emission. Keep this invariant or source/rich sync loops return.
- Keep Markdown rendering sanitized (DOMPurify) and HTML previews inside a sandboxed iframe with a
  strict CSP. Remote media stays opt-in; scripts are never enabled from the UI.
- Mermaid and its layout engines must stay in lazy chunks and out of the install-time precache
  (`vite.config.ts` `globIgnores`). Keep `securityLevel: 'strict'`.
- The precache uses a denylist, not an allowlist: Vite preloads every static dependency of a
  dynamic import, so one missing chunk makes the whole feature fail offline. If you exclude a
  chunk from the precache, verify nothing outside its own family imports it — the offline e2e
  test (`tests/e2e/offline.spec.ts`) guards the core chains.
- Media embeds go through `src/lib/media.ts` (5 MB cap, data URLs) so documents remain
  self-contained. Markdown images must round-trip through the WYSIWYG editor.
- Keep the HTML WYSIWYG behind `src/editors/htmlAdapter.ts`.
- Cleanup transforms in `src/lib/cleanup/` stay pure functions with unit tests.

## Verification

A task is complete when all of these pass:

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm check:bundle
```

Run `pnpm test:e2e` for flows that touch editing, persistence, or downloads. Check keyboard access
and both viewport sizes (390 px and 1280 px) for UI changes. `tests/e2e/a11y.spec.ts` runs axe over
the editor shell, preview, and settings dialog and fails on serious or critical WCAG A/AA issues.

## Content accuracy

Keep public claims consistent with the shipped behaviour. Do not add provider promises, pricing
claims, or internal operational details to this repository. Privacy wording must match the deployed
Cloudflare zone: Web Analytics is enabled with automatic edge injection, so if it is ever turned
off, remove the page-view wording rather than leaving a claim that no longer describes the site.
