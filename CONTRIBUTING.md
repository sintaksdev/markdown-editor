# Contributing

Thanks for your interest in contributing to the sintaks.dev Markdown Editor.
This document covers the development setup and the expectations for changes.

## Setup

Requires Node.js 20+ and pnpm 12+.

```sh
git clone https://github.com/sintaksdev/markdown-editor.git
cd markdown-editor
pnpm install
pnpm dev        # http://localhost:5173
```

End-to-end tests need the Playwright browser once:

```sh
pnpm exec playwright install chromium
```

## Before opening a pull request

Run the full local verification, the same checks CI enforces:

```sh
pnpm typecheck   # TypeScript, no errors allowed
pnpm lint        # eslint
pnpm test        # vitest unit tests
pnpm build       # production build
pnpm check:bundle  # initial JS must stay under 250 kB gzipped
pnpm test:e2e    # playwright, desktop and phone viewports
```

## Expectations

- **Bundle budget.** The initial JavaScript payload must stay under 250 kB
  gzipped. Heavy features (Mermaid, KaTeX, the rich-text engine) must stay in
  lazily imported chunks. Run `pnpm check:bundle` before pushing.
- **Offline first.** Anything needed for core editing must work without a
  network after install. If you add a lazily loaded feature, confirm it still
  loads offline after the service worker has cached it, or accept that it is
  online-only and degrade gracefully.
- **Local first.** No backend calls, and no remote resources beyond the
  Cloudflare Web Analytics beacon, which the CDN injects rather than this
  repository. Never send document content, file names, or linked document
  URLs to analytics. Documents live in IndexedDB on the device.
- **Tests.** Bug fixes should come with a regression test. New behaviour
  should be covered by unit tests, plus an end-to-end test when it touches
  user-facing flows.
- **Style.** Run `pnpm format` (Prettier) before committing. Match the
  existing component patterns in `src/components`.
- **Design intent.** Read `DESIGN.md` before restructuring the UI. The
  interface should stay quiet and utilitarian; avoid decorative complexity.
- Keep pull requests focused. One fix or one feature per PR.

## Project layout

- `src/components` — Preact UI (toolbar, workbench panels, dialogs)
- `src/editors` — CodeMirror source editor, Tiptap and contenteditable WYSIWYG editors
- `src/lib` — pure logic: markdown pipeline, cleanup rules, clipboard, files, media, math
- `src/state` — document store, IndexedDB persistence, settings
- `tests/unit` — vitest, `tests/e2e` — playwright
- `scripts` — build-time tooling (icons, logo, bundle check, deploy)

## Reporting bugs

Use the [bug report template](https://github.com/sintaksdev/markdown-editor/issues/new?template=bug_report.yml).
Include the browser and version, the document type (Markdown or HTML), and a
minimal sample that reproduces the problem. Sample content matters more than
descriptions for parser issues.

## Security issues

Do not open a public issue. See [SECURITY.md](SECURITY.md).
