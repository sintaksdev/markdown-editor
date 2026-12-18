# sintaks-dev-editor

A lightweight, offline-first Markdown and HTML editor for cleaning up output from AI assistants.
Part of [sintaks.dev](https://sintaks.dev), deployed as a static app at **editor.sintaks.dev**.

Everything runs in the browser. Documents live in IndexedDB, nothing is uploaded, and there is no
backend, account, or telemetry.

## Principles

- **Lightweight**: the initial JS bundle stays under 250 kB gzipped; the rich-text engine and
  syntax highlighter are lazy-loaded chunks.
- **Local-first**: files stay on the device.
- **Built for AI output**: messy Markdown, whole-response code fences, full HTML documents, and
  chat preambles are first-class cases.
- **Installable**: a PWA that works offline on desktop and mobile.

## Commands

```sh
pnpm install
pnpm dev            # local dev server (http://localhost:5173)
pnpm build          # static output in dist/
pnpm preview        # serve the built output
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest unit tests
pnpm test:e2e       # playwright (desktop + phone viewports)
pnpm check:bundle   # fails if initial JS exceeds 250 kB gzipped
pnpm icons          # regenerate PWA PNG icons from scripts/generate-icons.mjs
pnpm deploy         # build and upload dist/ to S3-compatible storage
```

## Features

| Area | Shipped |
| --- | --- |
| Source editing | CodeMirror 6 with Markdown/HTML highlighting, find & replace, wrap and line-number settings |
| Markdown WYSIWYG | Tiptap 3 + GFM tables, task lists, links, code blocks, formatting toolbar |
| HTML WYSIWYG | DOM-preserving contenteditable engine that edits `<body>` and keeps `<head>`, `<title>`, `<style>` and body attributes |
| Layout | Desktop split (source + rich), single-pane source/rich/preview; mobile segmented switcher; per-device mode memory |
| Preview | Sanitized Markdown (markdown-it + DOMPurify) with syntax highlighting and copy buttons; HTML in a sandboxed iframe with a strict CSP |
| File I/O | Open, drag-and-drop, clipboard paste with type detection, download, File System Access save-in-place (Chromium) |
| Persistence | IndexedDB autosave (300 ms debounce), last document restored, 20 local snapshots per document |
| AI cleanup | Strip preambles/closers, unwrap whole-response fences, normalize headings, fix list indentation, extract HTML from prose |
| Tools | Diff against the original paste with per-hunk revert, outline, format conversion (HTML → Markdown), word/char/token counts |
| PWA | Manifest, maskable icons, Workbox precache, update toast, file handler and share target |
| Export | Download `.md`/`.html`, standalone HTML with embedded styles, print/PDF stylesheet |

## Architecture

```text
src/
├── App.tsx                 # shell: panes, mode routing, shortcuts, panels
├── state/
│   ├── store.ts            # Preact signals: documents, preferences, save state
│   ├── storage.ts          # IndexedDB (documents, preferences, snapshots)
│   └── pwa.ts              # service-worker update + install prompt
├── editors/
│   ├── SourceEditor.tsx    # CodeMirror 6
│   ├── MarkdownWysiwyg.tsx # lazy Tiptap chunk
│   ├── HtmlWysiwyg.tsx     # lazy contenteditable chunk
│   ├── contentEditableAdapter.ts
│   ├── htmlAdapter.ts      # swap-in contract for another HTML engine
│   └── PreviewPane.tsx     # lazy markdown-it/DOMPurify + sandboxed iframe
├── lib/
│   ├── markdown.ts         # renderer + sanitizer + standalone HTML export
│   ├── htmlDocument.ts     # full-document split/reassemble + sandbox CSP
│   ├── cleanup/            # pure AI-output cleanup transforms
│   └── detectType.ts       # paste heuristic (markdown vs html)
└── styles/                 # tokens.css, app.css, preview.css
```

The canonical state is a single string per document plus its type. Editors never store
ProseMirror JSON or DOM state as the source of truth; each editor receives the canonical string
and emits changes back. The source editor is authoritative while focused, and the rich pane is
updated after a 200 ms debounce so typing never fights the serializer.

## Editor decisions (Phase 0 spikes)

- **Markdown WYSIWYG: Tiptap 3.** The round-trip suite in
  `tests/unit/tiptap-roundtrip.test.ts` covers GFM tables, task lists, fenced code with language
  tags, nested lists, blockquotes, and inline formatting. Measured lazy chunk: **~146 kB gzipped**
  (target was < 160 kB).
- **HTML WYSIWYG: custom contenteditable engine.** HugeRTE was rejected on bundle size (~400 kB+)
  and its imperative UI. SunEditor v3 was evaluated and rejected: it rewrites the content it is
  given (content-filtering pipeline) so arbitrary AI-authored classes, inline styles, and data
  attributes do not survive, and it ships ~870 kB minified JS plus 135 kB CSS. The shipped engine
  edits the body DOM in place, costs no extra JS, and sits behind `src/editors/htmlAdapter.ts` so a
  library can be dropped in later without touching the shell.
- **Initial JS**: see `pnpm check:bundle` output; budget is enforced in CI.

## Security

- Rendered Markdown is sanitized with DOMPurify (scripts, styles, event handlers, and forms are
  stripped; external links get `rel="noopener noreferrer"`).
- HTML previews render inside `<iframe sandbox="">` with
  `default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:`. Scripts and network access
  are blocked; nothing is relaxed without an explicit user action.
- No content leaves the browser without an explicit download, copy, or save action.

## Deployment

Static build, S3-compatible object storage behind `editor.sintaks.dev` (HTTPS is required for the
service worker). `scripts/deploy-s3.sh` syncs `dist/` with long-lived immutable caching for hashed
assets and `no-cache` for `index.html`, `sw.js`, and the manifest.

```sh
S3_BUCKET=editor.sintaks.dev S3_PROFILE=sintaks pnpm deploy
DEPLOY_DRY_RUN=1 pnpm deploy   # print commands without uploading
```

Credentials come from the named AWS profile and never live in this repository.

## Documentation

- `ROADMAP.md`: product vision, phases, risks.
- `IMPLEMENTATION_PLAN.md`: engineering breakdown, structure, quality gates.
- `DESIGN.md`: shared sintaks.dev design tokens (blue/white/black) and design laws.

## License

MIT. See `LICENSE`.
