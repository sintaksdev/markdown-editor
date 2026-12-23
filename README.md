# Markdown.ai.id by Sintaks.dev

[![CI](https://github.com/sintaksdev/markdown-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/sintaksdev/markdown-editor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live app](https://img.shields.io/badge/live-markdown.ai.id-0062e1)](https://markdown.ai.id)

A lightweight, offline-first Markdown and HTML editor for cleaning up output from AI assistants.
Part of [sintaks.dev](https://sintaks.dev), deployed as a static app at **[markdown.ai.id](https://markdown.ai.id)**.

Everything runs in the browser. Documents live in IndexedDB, nothing is uploaded, and there is no
backend or account. Usage is counted with Cloudflare Web Analytics — cookie-free and aggregate; it
never receives document content, file names, or linked document URLs. See
[Privacy and analytics](#privacy-and-analytics).

![The editor in split view, light theme](docs/images/screenshot-light.png)

<details>
<summary>Dark theme</summary>

![The editor in split view, dark theme](docs/images/screenshot-dark.png)

</details>

Start with the editable `welcome.md` guide, or reopen the current guide from **Files → Open
welcome guide**. **Source** edits markup, **Visual** edits formatted text, and **Preview** shows
the rendered result. The activity rail separates **Files**, **Edit**, **Export**, and **Help**;
**Settings** and the theme toggle sit beside it. On narrow screens the rail becomes a row above the
editor. **Export** saves a copy or another format.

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
pnpm format         # prettier --write
pnpm test           # vitest unit tests
pnpm test:e2e       # playwright (desktop + phone viewports)
pnpm check:bundle   # fails if initial JS exceeds 250 kB gzipped
pnpm icons          # regenerate PWA PNG icons from scripts/generate-icons.mjs
pnpm logo           # regenerate the logo lockup and mark assets
pnpm og             # regenerate the 1200x630 social card
pnpm screenshots    # regenerate docs/images screenshots from a preview build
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
| Visual embeds | Mermaid and KaTeX blocks render inside the Visual editor with a live preview; click a block or its **Edit** button to reopen the insert dialog |
| Insert dialogs | KaTeX and Mermaid dialogs with starter presets, debounced live preview, syntax-error feedback, and Insert/Save/Delete |
| Context menu | Right-click in either pane for inline formatting, block commands, and inserts (math, diagram, media), with keyboard navigation |
| Clipboard | Copy as Markdown, rich HTML (Notion/Docs/Gmail), or plain text; per-code-block copy |
| Media | Images, video, and audio from paste, drag-drop, the insert picker, or data URLs; 5 MB embed cap; remote media is opt-in in the HTML preview |
| Themes | Light, dark, and system, with a one-click toolbar toggle and no flash on load |
| File I/O | Open, drag-and-drop, clipboard paste with type detection, download, File System Access save-in-place (Chromium) |
| Open from URL | Load a Markdown or HTML file from a link (`?url=` query or `/https://…` path), GitHub and GitLab blob links rewritten to raw, 5 MB cap, 15 s timeout |
| Persistence | IndexedDB autosave (300 ms debounce), last document restored, 20 local snapshots per document |
| AI cleanup | Strip preambles/closers, unwrap whole-response fences, normalize headings, fix list indentation, extract HTML from prose |
| Tools | Diff against the original paste with per-hunk revert, outline, format conversion both ways, preview width, word/char/token counts |
| Help | Rail section with a clickable Markdown cheat sheet, snippet search, shortcuts, and a plain-language privacy summary |
| Markdown help | Searchable syntax reference with one-click insert at the cursor (Help rail section, or **Syntax help** in the source pane) |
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
├── components/
│   ├── Workbench.tsx       # activity rail, sections, phone menu
│   ├── SourceBar.tsx       # source formatting row
│   ├── FormatBar.tsx       # visual formatting row
│   ├── EditorContextMenu.tsx
│   ├── MarkdownHelp.tsx    # cheat sheet + snippet search
│   ├── MathModal.tsx       # KaTeX insert/edit
│   ├── MermaidModal.tsx    # diagram insert/edit
│   ├── OpenUrlModal.tsx    # load a document from a link
│   ├── PrivacyDialog.tsx   # what is stored locally and what is counted
│   └── Modal.tsx, Icon.tsx, Logo.tsx, EditorTooltip.tsx, …
├── editors/
│   ├── SourceEditor.tsx    # CodeMirror 6
│   ├── MarkdownWysiwyg.tsx # lazy Tiptap chunk
│   ├── HtmlWysiwyg.tsx     # lazy contenteditable chunk
│   ├── contentEditableAdapter.ts
│   ├── htmlAdapter.ts      # swap-in contract for another HTML engine
│   ├── extensions/         # media, KaTeX and Mermaid node views
│   └── PreviewPane.tsx     # lazy markdown-it/DOMPurify + sandboxed iframe
├── lib/
│   ├── markdown.ts         # renderer + sanitizer + standalone HTML export
│   ├── htmlDocument.ts     # full-document split/reassemble + sandbox CSP
│   ├── math.ts             # lazy KaTeX renderer
│   ├── mermaid.ts          # lazy diagram renderer (theme-aware, strict security)
│   ├── remoteFile.ts       # URL parsing, GitHub/GitLab raw rewrite, fetch guards
│   ├── markdownHelp.ts     # cheat-sheet data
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
- **Initial JS**: see `pnpm check:bundle` output; the 250 kB budget is enforced in CI. Latest local
  run: **228.8 kB gzipped** initial JS.

## Security

- Rendered Markdown is sanitized with DOMPurify (scripts, styles, event handlers, and forms are
  stripped; external links get `rel="noopener noreferrer"`).
- HTML previews render inside `<iframe sandbox="">` with
  `default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:`. Scripts and network access
  are blocked by default; the preview header offers an explicit **Remote media: on** toggle that
  only relaxes `img-src`/`media-src` to `https:`. Scripts are never enabled from the UI.
- Mermaid runs with `securityLevel: 'strict'` so diagram labels cannot inject HTML or click handlers.
- Document content never leaves the browser except through an explicit download, copy, save, or
  **Open from URL** action. The URL loader fetches with `mode: 'cors'` and `credentials: 'omit'`,
  caps the response at 5 MB, times out after 15 s, and rejects binary content types.
- The one outbound request the app makes on its own is the Cloudflare page-view beacon, which
  receives no document content (see below).
- A linked-document URL is stripped from the address bar by an inline script in `index.html` before
  any deferred script runs, so a `?url=` value carrying a token never reaches analytics.

## Privacy and analytics

Documents are stored in IndexedDB on the device; there is no account, no backend, and no
server-side processing of document content.

Page views are counted with **Cloudflare Web Analytics**: no cookies, no tracking identifiers, no
cross-site tracking, and no per-user profile. It records the page URL, referrer, country, and basic
device and browser type. Because nothing is stored on or read from the device and no identifier is
created, the site runs without a consent banner; Cloudflare processes the data under its data
processing addendum.

- The beacon is injected by Cloudflare at the CDN edge, not by this repository, so it does not appear
  in `index.html` and is not covered by the bundle budget.
- Never send document content, file names, or linked-document URLs to analytics.
- `tests/e2e/seo.spec.ts` and `AGENTS.md` record the wording rules; if Web Analytics is ever turned
  off for the zone, the page-view wording must be removed from the docs and the in-app Privacy
  dialog rather than left standing.
- Installed PWA users load `index.html` from the service-worker precache, which has no beacon, so
  the dashboard counts first loads rather than returning visits.

## Deployment

Static build, S3-compatible object storage behind `markdown.ai.id` (HTTPS is required for the
service worker). `scripts/deploy.mjs` mirrors the landing site's deploy: it creates the bucket
with a public-read policy on first run, syncs `dist/` with year-long immutable caching for hashed
assets, and re-uploads the entry points — `index.html`, `sw.js`, the manifest, `robots.txt`,
`sitemap.xml`, `llms.txt`, and `og-image.png` — with `no-cache` headers and per-file retries. The
crawler- and scraper-facing files are excluded from the immutable sync on purpose, so a copy change
reaches search engines and social cards immediately. Old chunks are kept so open tabs never hit
version skew.

```sh
S3_BUCKET=markdown.ai.id S3_PROFILE=sintaks pnpm deploy
DEPLOY_DRY_RUN=1 pnpm deploy   # print commands without uploading
```

Credentials come from the named AWS profile and never live in this repository.

### Cloudflare rewrite rules

The bucket root is a denied listing, so two rules are needed at the edge. Both are **Transform
Rules → Rewrite URL**, not redirects: a redirect would change `location.pathname` and lose the
information the app needs.

| Purpose | Rule |
| --- | --- |
| Bare domain | URI Path **equals** `/` → Rewrite to `/index.html` |
| Linked documents | URI Path **matches regex** `^/https?:/` → Rewrite to `/index.html` |

The deploy also uploads the root document under the literal key `/`, the `www.sintaks.dev`
convention, so a rewrite to `//` works too.

The second rule is what makes the path form of [Open from URL](#features) work —
`markdown.ai.id/https://example.com/README.md`. Without it the bucket answers `AccessDenied` for
that path and the app never boots. The `?url=` query form needs no extra rule because it lands on
`/`, which the first rule already rewrites.

Two things to know when verifying the rule:

- **Test in a private window.** Once the PWA is installed, the service worker answers navigations
  from its precache (`navigateFallback`), so the path form appears to work even when the edge rule
  is missing. `pnpm preview` behaves the same way locally. A cold request is the only honest test:
  `curl -s -o /dev/null -w "%{http_code}\n" "https://markdown.ai.id/https://example.com/x.md"`
  must return `200`, not `403`.
- **The regex needs the leading slash** (`^/https?:/`, not `^https?:/`) so it matches both
  `/https://…` and the collapsed `/https:/…`.

### Answer engines

`llms.txt`, `robots.txt`, and `sitemap.xml` describe the site to crawlers. `index.html` carries a
single JSON-LD `@graph` with `Organization` (including a 512 px logo), `WebSite`, `WebPage`,
`WebApplication`, `HowTo`, and `FAQPage`. The FAQ and how-to steps live inside the static `#app`
shell for non-JS crawlers (keeping the mounted editor a full-viewport app with no footer below it)
and are available to users from **Help → About & FAQ**. `tests/e2e/seo.spec.ts` enforces the title
and description lengths, the required schema types, the About dialog, and a 500-word floor in the
raw HTML.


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
- `AGENTS.md`: the rules an automated agent must follow in this repository, including the
  telemetry and public-claim constraints.
- `llms.txt` (served at `/llms.txt`): the machine-readable summary answer engines read.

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
