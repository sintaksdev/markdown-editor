# sintaks.dev Markdown Editor

[![CI](https://github.com/sintaksdev/markdown-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/sintaksdev/markdown-editor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live app](https://img.shields.io/badge/live-markdown.ai.id-0062e1)](https://markdown.ai.id)

A lightweight, offline-first Markdown and HTML editor for cleaning up output from AI assistants.
Part of [sintaks.dev](https://sintaks.dev), deployed as a static app at **[markdown.ai.id](https://markdown.ai.id)**.

Everything runs in the browser. Documents live in IndexedDB, nothing is uploaded, and there is no
backend or account. Usage is counted with Cloudflare Web Analytics — cookie-free and aggregate; it
never receives document content, file names, or linked document URLs.

![The editor in split view, light theme](docs/images/screenshot-light.png)

<details>
<summary>Dark theme</summary>

![The editor in split view, dark theme](docs/images/screenshot-dark.png)

</details>

Start with the editable `welcome.md` guide, or reopen the current guide from **Files → Open
welcome guide**. **Source** edits markup, **Visual** edits formatted text, and **Preview** shows
the rendered result. The activity rail separates **Files**, **Edit**, **Export**, and **Settings**.
On narrow screens it becomes a row above the editor. **Export** saves a copy or another format.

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
pnpm logo           # regenerate the logo lockup and mark assets
pnpm deploy         # build and upload dist/ to S3-compatible storage
```

## Features

| Area | Shipped |
| --- | --- |
| Source editing | CodeMirror 6 with Markdown/HTML highlighting, find & replace, Cmd/Ctrl+B/I/K shortcuts, optional Vim keymap, wrap and line-number settings |
| Markdown WYSIWYG | Tiptap 3 + GFM tables, task lists, links, code blocks, formatting toolbar |
| HTML WYSIWYG | DOM-preserving contenteditable engine that edits `<body>` and keeps `<head>`, `<title>`, `<style>` and body attributes |
| Layout | Desktop split (source + visual), single-pane Source/Visual/Preview; mobile segmented switcher; per-device mode memory |
| Preview | Sanitized Markdown (markdown-it + DOMPurify) with syntax highlighting and copy buttons; HTML in a sandboxed iframe with a strict CSP |
| Diagrams | ` ```mermaid ` fences render to inline SVG, theme-aware, lazy-loaded; the fenced source stays copyable and invalid diagrams fall back to code |
| Math | KaTeX for `$...$`, `$$...$$`, `\(...\)` and `\[...\]`, lazy-loaded; code blocks are never math-rendered |
| Clipboard | Copy as Markdown, rich HTML (Notion/Docs/Gmail), or plain text; per-code-block copy |
| Media | Images, video, and audio from paste, drag-drop, the insert picker, or data URLs; 5 MB embed cap; remote media is opt-in in the HTML preview |
| Themes | Light, dark, and system, with a one-click toolbar toggle and no flash on load |
| File I/O | Open, drag-and-drop, clipboard paste with type detection, download, File System Access save-in-place (Chromium) |
| Persistence | IndexedDB autosave (300 ms debounce), last document restored, 20 local snapshots per document |
| AI cleanup | Strip preambles/closers, unwrap whole-response fences, normalize headings, fix list indentation, extract HTML from prose |
| Tools | Diff against the original paste with per-hunk revert, outline, format conversion both ways, preview width, word/char/token counts |
| Markdown help | Searchable syntax reference with one-click insert at the cursor (Edit, or **Syntax help** in the source pane) |
| Shortcuts | Cmd/Ctrl+S saves, Cmd/Ctrl+F finds in Source, and Alt/Option+Shift plus O, N, E, M or K opens a file, starts a document, opens Export, opens Markdown help, or lists shortcuts; Ctrl/Cmd+N, O, T, W, P and the common Shift chords stay with the browser |
| PWA | Manifest, maskable icons, Workbox precache, update toast, file handler and share target |
| Export | Toolbar **Export file** menu for a plain download copy, standalone HTML with embedded styles, and print/PDF; clipboard formats in the Export panel |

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
│   ├── mermaid.ts          # lazy diagram renderer (theme-aware, strict security)
│   ├── media.ts            # media detection, data-URL embeds, snippets
│   ├── cleanup/            # pure AI-output cleanup transforms
│   └── detectType.ts       # paste heuristic (markdown vs html)
└── styles/                 # tokens.css, app.css, preview.css
```

The canonical state is a single string per document plus its type. Editors never store
ProseMirror JSON or DOM state as the source of truth; each editor receives the canonical string
and emits changes back.

Every content update carries an origin (`source`, `rich`, or `external`). An editor never re-applies
an update that it produced itself, which is what prevents source ↔ rich feedback loops and cursor
resets; external pushes (cleanup, diff revert, snapshots, media inserts) are applied to both panes.
Source emissions are delivered outside the CodeMirror transaction and rich updates are debounced
(150 ms), so neither pane fights the other while typing.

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
- **Mermaid**: rendered on demand from a lazy chunk graph (~5 MB of raw chunks, never in the initial
  bundle). It is deliberately excluded from the install-time precache and cached by the service
  worker on first use, so the offline install stays around 1.4 MB. Rendering uses
  `securityLevel: 'strict'` with error rendering suppressed; a broken diagram keeps its code block
  and shows a failure badge.
- **Media**: images use a Markdown image node (so `![alt](src)` round-trips), video/audio use a
  small atom node that serializes back to raw HTML. Embeds are capped at 5 MB per file and stored as
  data URLs, so documents stay self-contained and offline-safe.
- **KaTeX**: the renderer and its fonts are lazy chunks (precached for offline math); documents
  without math delimiters never fetch them. Malformed formulas degrade to literal text.
- **Initial JS**: see `pnpm check:bundle` output; budget is enforced in CI. Latest local run:
  **213 kB gzipped** initial, Lighthouse **Performance 100 / Accessibility 100 / Best Practices 100**.

## Security

- Rendered Markdown is sanitized with DOMPurify (scripts, styles, event handlers, and forms are
  stripped; external links get `rel="noopener noreferrer"`).
- HTML previews render inside `<iframe sandbox="">` with
  `default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:`. Scripts and network access
  are blocked by default; the preview header offers an explicit **Remote media: on** toggle that
  only relaxes `img-src`/`media-src` to `https:`. Scripts are never enabled from the UI.
- Mermaid runs with `securityLevel: 'strict'` so diagram labels cannot inject HTML or click handlers.
- No content leaves the browser without an explicit download, copy, or save action.

## Deployment

Static build, S3-compatible object storage behind `markdown.ai.id` (HTTPS is required for the
service worker). `scripts/deploy.mjs` mirrors the landing site's deploy: it creates the bucket
with a public-read policy on first run, syncs `dist/` with year-long immutable caching for hashed
assets, and re-uploads `index.html`, `sw.js`, the manifest, `robots.txt`, and `sitemap.xml` with
`no-cache` headers and per-file retries. Old chunks are kept so open tabs never hit version skew.

```sh
S3_BUCKET=markdown.ai.id S3_PROFILE=sintaks pnpm deploy
DEPLOY_DRY_RUN=1 pnpm deploy   # print commands without uploading
```

Credentials come from the named AWS profile and never live in this repository.

One manual edge step: the bucket root is a denied listing, so Cloudflare needs a rewrite for the
bare domain — a static URL rewrite (Transform Rule) of `/` to `/index.html`. Every other path
passes through unchanged. The deploy also uploads the root document under the literal key `/`,
the `www.sintaks.dev` convention, so a rewrite to `//` works too.


### Continuous deployment

Every push to `main` deploys automatically after the verify and end-to-end jobs pass
(`.github/workflows/ci.yml`, `deploy` job). The workflow needs two repository secrets
(**Settings → Secrets and variables → Actions**):

| Secret | Value |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | the is3/cloudhost access key |
| `AWS_SECRET_ACCESS_KEY` | the is3/cloudhost secret key |

The job runs in the `production` environment, so you can add required reviewers or
restrictions under **Settings → Environments** if the repository grows maintainers.
Pull requests never deploy. Local manual deploys with `pnpm deploy` keep working
through the `markdown.ai.id` AWS profile.

## Documentation

- `ROADMAP.md`: product vision, phases, risks.
- `IMPLEMENTATION_PLAN.md`: engineering breakdown, structure, quality gates.
- `DESIGN.md`: shared sintaks.dev design tokens (blue/white/black) and design laws.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the development setup,
the verification checks CI enforces, and the project constraints (250 kB initial bundle,
offline-first, no backend). Please use the issue templates for
[bug reports](https://github.com/sintaksdev/markdown-editor/issues/new?template=bug_report.yml)
and [feature requests](https://github.com/sintaksdev/markdown-editor/issues/new?template=feature_request.yml).

Security issues should be reported privately, see [SECURITY.md](SECURITY.md).
Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE). Copyright sintaks.dev contributors.
