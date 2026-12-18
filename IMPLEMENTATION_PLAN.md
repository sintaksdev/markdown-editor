# Implementation Plan: sintaks.dev Markdown Editor

Actionable engineering breakdown for `sintaksdev-markdown-editor`, translating `ROADMAP.md` into architecture, directory structure, concrete tasks, verification criteria, and build sequence.

---

## 1. Architecture & Core Design

### 1.1 Canonical State Model
Everything revolves around a single canonical string per document (`content`) plus its `type` (`'markdown' | 'html'`). All editors (Source, Markdown WYSIWYG, HTML WYSIWYG) and Preview read from and write to this model—never storing ProseMirror JSON or temporary DOM state as the source of truth.

```ts
export type DocType = 'markdown' | 'html';
export type ViewMode = 'split' | 'source' | 'wysiwyg' | 'preview';

export interface DocumentRecord {
  id: string;                 // UUID
  name: string;               // e.g. "untitled.md"
  type: DocType;
  content: string;            // Canonical Markdown or full HTML string
  originalContent?: string;   // Snapshot from paste/open for Diff view (Phase 3)
  updatedAt: number;          // Epoch ms
}

export interface EditorPreferences {
  desktopMode: ViewMode;      // Default: 'split' (Source + WYSIWYG)
  mobileMode: ViewMode;       // Default: 'source'
  theme: 'system' | 'light' | 'dark';
  fontSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
}
```

### 1.2 Two-Way Sync Loop Prevention
In `split` mode (desktop default), Source (CodeMirror 6) and WYSIWYG (Tiptap or HTML WYSIWYG) sit side-by-side:
- Maintain a `lastOrigin: 'source' | 'wysiwyg' | 'external'` flag and debounce WYSIWYG → Source serialization (`~150ms`) and Source → WYSIWYG re-parsing (`~200ms`) so rapid typing never causes cursor jumps or feedback loops.
- When `lastOrigin === 'source'`, the WYSIWYG pane skips emitting `onUpdate` back to state when applying the incoming update (`emitUpdate: false`).
- Before switching to WYSIWYG or when a round-trip mismatch occurs, save a quick undo snapshot in memory so the user can always revert to raw source.

### 1.3 Full-Document HTML Editing Strategy
AI assistants often output complete HTML files (`<!DOCTYPE html><html><head>...</head><body>...</body></html>`) as well as raw HTML fragments:
- **Parser/Reassembler (`src/lib/htmlDocument.ts`)**:
  - Detect whether `content` has a full document envelope (`<html` / `<head` / `<body`).
  - Split into `{ preamble, headHtml, bodyAttributes, bodyHtml, isFullDocument }`.
  - Pass only `bodyHtml` (sanitized for editing if needed, preserving structure) to the HTML WYSIWYG editor.
  - On change, reassemble `bodyHtml` back into the original envelope so `<head>` metadata, `<style>` tags, and `<title>` aren't stripped.
- **Preview**: Always render full HTML inside `<iframe sandbox="" srcdoc={...}>` with a strict CSP `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:;">` (no scripts, no network requests by default).

### 1.4 Lazy-Loading & Bundle Splitting
Keep initial JS `< 250 KB` gzipped so mobile opens in `< 1s`:
- **Eager core**: Preact app shell, IndexedDB persistence, Toolbar, theme tokens, CodeMirror 6 (loaded on first paint on mobile, or alongside split pane on desktop).
- **Lazy chunks (`import(...)`)**:
  - `src/editors/MarkdownWysiwyg.tsx` (Tiptap + ProseMirror + `tiptap-markdown`)
  - `src/editors/HtmlWysiwyg.tsx` (HugeRTE or SunEditor — whichever wins Phase 0 spike)
  - `src/lib/cleanup/` & `src/lib/diff.ts` (Phase 3)
  - `src/lib/htmlToMd.ts` (Phase 3)
  - `mermaid` & `katex` (Phase 5)

---

## 2. Target Project Structure

```text
sintaksdev-markdown-editor/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Lint, typecheck, unit tests, bundle size check, build
├── public/
│   ├── icons/                     # PWA icons (192, 512, maskable) + favicon
│   └── robots.txt
├── scripts/
│   ├── check-bundle-size.mjs      # Fail CI if core chunk > 250 KB gzipped
│   └── deploy-s3.sh               # Build + sync dist/ to S3 with Cache-Control headers
├── src/
│   ├── main.tsx                   # Entry point
│   ├── App.tsx                    # Shell: toolbar, responsive split/tab workspace, status bar
│   ├── styles/
│   │   ├── tokens.css             # sintaks.dev blue/white/black CSS vars (light & dark)
│   │   ├── app.css                # Layout, responsive breakpoints, toolbar, print styles
│   │   └── preview.css            # Rendered Markdown typography
│   ├── state/
│   │   ├── store.ts               # Preact signals/context for active doc, mode, dirty state
│   │   ├── storage.ts             # IndexedDB wrapper (idb) for docs + snapshots + prefs
│   │   └── sync.ts                # Two-way Source <-> WYSIWYG sync coordinator
│   ├── components/
│   │   ├── Toolbar.tsx            # New, Open, Paste, Download, DocType toggle, Mode switcher
│   │   ├── FormatBar.tsx          # Shared formatting actions for Source & WYSIWYG
│   │   ├── StatusBar.tsx          # Words, chars, est. tokens, save status, mode indicator
│   │   ├── UpdateToast.tsx        # PWA update-available + install prompt banner
│   │   └── DropZone.tsx           # Drag-and-drop .md / .html files
│   ├── editors/
│   │   ├── SourceEditor.tsx       # CodeMirror 6 (Markdown & HTML lang packs, themes)
│   │   ├── MarkdownWysiwyg.tsx    # Lazy-loaded Tiptap editor + Preact toolbar
│   │   ├── HtmlWysiwyg.tsx        # Lazy-loaded HTML WYSIWYG wrapper (chosen in Phase 0)
│   │   └── PreviewPane.tsx        # markdown-it + DOMPurify | sandboxed iframe for HTML
│   ├── lib/
│   │   ├── markdown.ts            # markdown-it config + DOMPurify rules
│   │   ├── htmlDocument.ts        # Full HTML split/reassemble + sandbox srcdoc builder
│   │   ├── fileIO.ts              # File picker open, clipboard paste, Blob download
│   │   └── detectType.ts          # Heuristic: pasted content -> 'markdown' vs 'html'
│   └── sw-register.ts             # vite-plugin-pwa registration & update hook
├── tests/
│   ├── unit/                      # Vitest: round-trip, htmlDocument, cleanup, detectType
│   ├── fixtures/                  # Messy ChatGPT/Claude/Gemini outputs (.md & .html)
│   └── e2e/                       # Playwright: edit, reload recovery, offline, download
├── index.html
├── LICENSE                        # MIT License
├── package.json
├── tsconfig.json
├── vite.config.ts                 # Preact + vite-plugin-pwa + manualChunks
└── README.md
```

---

## 3. Phase-by-Phase Implementation Tasks

### Phase 0: Foundations & Spikes (~1 week)

#### 0.1 Repository & Tooling Setup
1. Initialize `package.json` with `"name": "sintaksdev-markdown-editor"`, `"private": false`, `"license": "MIT"`.
2. Install core dev/runtime dependencies:
   - `preact`, `@preact/preset-vite`, `vite`, `typescript`
   - `eslint`, `@typescript-eslint/*`, `prettier`
   - `vitest`, `@testing-library/preact`, `jsdom`
3. Add `LICENSE` (MIT, copyright owner) and `README.md` (overview, local dev, S3 static deployment).
4. Create `.github/workflows/ci.yml` running `typecheck`, `lint`, `test`, `build`, and `check-bundle-size.mjs`.

#### 0.2 Design Tokens (`src/styles/tokens.css`)
- Define semantic tokens using the sintaks.dev **blue / white / black** palette:
  - **Light**: white background (`#ffffff`), subtle gray-blue surface (`#f8fafc`), near-black text (`#0a0a0a`), sintaks blue primary accent (`#2563eb` placeholder until exact hex provided), crisp 1px borders.
  - **Dark**: true/deep black background (`#000000` / `#0a0a0a`), elevated dark surface (`#111318`), white text (`#ffffff`), high-contrast sintaks blue accent (`#3b82f6`).
- Respect `prefers-color-scheme` by default, overridable via `data-theme="light" | "dark"` on `<html>`.

#### 0.3 Technical Spikes (Gate before Phase 1)
1. **Spike A — Tiptap Markdown Round-Trip**:
   - Install `@tiptap/core`, `@tiptap/starter-kit`, `@tiptap/extension-table`, `@tiptap/extension-task-list`, `@tiptap/extension-task-item`, `@tiptap/extension-link`, `tiptap-markdown`.
   - Build a test suite (`tests/unit/tiptap-roundtrip.test.ts`) running real AI-generated Markdown fixtures: nested lists, GFM tables, fenced code blocks with language tags, task lists, blockquotes, inline HTML.
   - Measure gzipped bundle size of the Tiptap chunk.
   - **Pass criteria**: no silent data deletion on round-trip; chunk `< 160 KB` gzipped.
2. **Spike B — HTML WYSIWYG Evaluation (`HugeRTE` vs `SunEditor`)**:
   - Prototype both behind a tiny `{ getHtml(), setHtml(s), onChange(cb), destroy() }` interface.
   - Compare on: (a) gzipped bundle size, (b) preservation of custom classes/attributes/styles inside `<body>`, (c) mobile touch selection & virtual keyboard behavior, (d) dark-mode theming.
   - Record decision in `ROADMAP.md` / `README.md`.
3. **App Shell & Data Model**:
   - Implement `DocumentRecord`, `EditorPreferences`, `src/state/store.ts`, and empty responsive `App.tsx` shell (toolbar + split desktop / single mobile pane).

**Phase 0 Exit Check**: `npm run build` outputs static `dist/`, CI passes, both spikes have documented winners and passing fixture tests.

---

### Phase 1: MVP Editor (~3 weeks)

#### 1.1 Source Editor (`src/editors/SourceEditor.tsx`)
- Integrate CodeMirror 6 (`@codemirror/state`, `@codemirror/view`, `@codemirror/commands`, `@codemirror/lang-markdown`, `@codemirror/lang-html`).
- Configure dynamic language compartment (`markdown()` vs `html()`), line wrapping toggle, and custom light/dark CodeMirror theme matching `tokens.css`.
- Expose imperative sync method so external/WYSIWYG updates apply cleanly without resetting scroll position.

#### 1.2 Markdown WYSIWYG (`src/editors/MarkdownWysiwyg.tsx`)
- Lazy-loaded via `lazy()` / dynamic `import()`.
- Tiptap instance wired to Preact component with custom formatting toolbar (H1–H3, Bold, Italic, Code, Code Block, Link, Bullet/Ordered/Task List, Table insert/edit, Blockquote, Undo/Redo).
- Bidirectional sync via `src/state/sync.ts`.

#### 1.3 HTML WYSIWYG (`src/editors/HtmlWysiwyg.tsx`)
- Lazy-loaded via dynamic `import()`.
- Integrates `src/lib/htmlDocument.ts` so full HTML documents preserve `<head>` and `<style>` tags while `<body>` is edited visually.
- Note: if Phase 0 Spike B shows major mobile regressions, ship mobile HTML as Source + Preview while keeping desktop HTML WYSIWYG, and address mobile in Phase 3.

#### 1.4 Preview Pane (`src/editors/PreviewPane.tsx`)
- **Markdown**: `markdown-it` (with GFM tables, task lists, linkify) → `DOMPurify.sanitize(...)`. Render inside `.preview-prose`.
- **HTML**: `<iframe sandbox="" srcDoc={buildSandboxedHtml(content)} />` with strict CSP blocking scripts and external fetches.

#### 1.5 Responsive Layout & Mode Persistence
- Breakpoint (`768px` or `900px`):
  - **Desktop (`>= 900px`)**: default `split` (Source left, WYSIWYG right), toggleable to `source`, `wysiwyg`, `split (source + preview)`, or `preview`.
  - **Mobile (`< 900px`)**: default `source` with segmented mode switcher (`Source | WYSIWYG | Preview`), sticky compact formatting bar above keyboard.
- Persist `desktopMode` and `mobileMode` separately in `EditorPreferences`.

#### 1.6 File I/O & Autosave
- **Paste from Clipboard**: `navigator.clipboard.readText()` + `detectType(text)` to auto-select `markdown` vs `html` (with manual override toggle in toolbar).
- **Open File**: `<input type="file" accept=".md,.markdown,.txt,.html,.htm">` + drag-and-drop (`DropZone.tsx`).
- **Download**: `Blob` + `<a download={doc.name}>` for `.md` or `.html`.
- **IndexedDB Persistence (`src/state/storage.ts`)**: `idb` database (`sintaks-editor-db`, stores: `documents`, `preferences`). Debounced autosave (`300ms`) on every edit; restore last active document on startup.

**Phase 1 Exit Check**: End-to-end Playwright test passes for: paste Markdown & HTML → edit in Source & WYSIWYG → reload page & verify recovery → download `.md` & `.html`, tested at both `1280x800` and `390x844` viewports.

---

### Phase 2: PWA, Offline & S3 Deployment (~1 week)

1. **PWA Manifest & Icons**:
   - Generate crisp SVG + PNG icons (`192x192`, `512x512`, `maskable`) using the sintaks.dev logo/palette.
   - Configure `vite-plugin-pwa`:
     - `registerType: 'prompt'` (so user gets a clean "Update available — Reload" toast instead of mid-edit page reloads).
     - `workbox.globPatterns: ['**/*.{js,css,html,svg,png,woff2}']` — precaches lazy chunks too so WYSIWYG works offline.
     - `file_handlers`: accept `.md`, `.markdown`, `.html`, `.htm`.
     - `share_target`: accept shared text/title/url into `/index.html?share=1` (handled cleanly by SW or query params on boot).
2. **Offline & Install UX (`src/components/UpdateToast.tsx`)**:
   - Listen for `beforeinstallprompt` (Chromium) and show a subtle install button; provide iOS "Add to Home Screen" hint in help menu.
   - Show toast when a new service worker is waiting.
3. **S3 Static Deployment (`scripts/deploy-s3.sh`)**:
   - Build `dist/`.
   - Sync `/assets/*` (hashed files) with `Cache-Control: public, max-age=31536000, immutable`.
   - Sync `index.html`, `manifest.webmanifest`, and `sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` so updates propagate immediately.
   - Ensure correct MIME types (`.js`, `.css`, `.webmanifest`, `.svg`).
4. **Audit**:
   - Run Lighthouse (Performance >= 90, PWA passing, Accessibility >= 90) against the deployed `editor.sintaks.dev` HTTPS endpoint.
   - Playwright offline test (`context.setOffline(true)` → reload → edit → download).

**Phase 2 Exit Check**: Installable on desktop & Android, works with network disabled, live on `https://editor.sintaks.dev` from S3 storage.

---

### Phase 3: AI-Output Workflow Features (~2–3 weeks)

1. **AI Cleanup Pipeline (`src/lib/cleanup/`)** — pure functions, 100% unit-tested:
   - `stripAiPreamble`: remove conversational openers/closers ("Sure! Here's...", "Let me know if you need...").
   - `unwrapOuterCodeFence`: detect when an entire Markdown response was wrapped in ```` ```markdown ... ``` ```` and unwrap safely.
   - `normalizeHeadings`: shift heading levels (e.g., H3-start → H1) and fix missing space after `#`.
   - `fixListIndentation`: normalize 2/4-space nested lists and broken numbering.
   - `cleanHtmlPreamble`: extract code block if an AI wrapped an HTML page in markdown fences.
   - One-click **"Clean AI Output"** menu with preview/undo + individual transforms.
2. **Copy Modes**:
   - Copy as raw Markdown, copy as Rich HTML (`ClipboardItem` with `text/html` + `text/plain` for pasting into Notion/Docs/Gmail), copy as stripped plain text.
3. **Code Block Helpers**:
   - Preview renderer adds language badge + Copy button to every `<pre><code>`.
   - Syntax highlighting in preview via lightweight lazy-loaded `highlight.js` (common languages subset) or `shiki` (if bundle fits) — prefer `highlight.js/lib/core` with ~15 common languages to stay light.
4. **Diff View**:
   - Store `originalContent` when pasting/opening.
   - Lazy-load `diff` (`diffLines`) to render a side-by-side or inline diff against the original AI output with per-hunk revert.
5. **Productivity Tools**:
   - Find & Replace panel with regex toggle (CodeMirror `@codemirror/search`).
   - Heading Outline drawer/sidebar (click to scroll/jump in both Source and WYSIWYG).
   - Format converters: Markdown → clean HTML (`markdown-it` + wrapper), HTML → Markdown (lazy-loaded `turndown` + GFM plugin).
   - Live status bar counts: words, characters, reading time, estimated tokens (`~chars/4` or lightweight tokenizer).
6. **File System Access API (Progressive Enhancement)**:
   - On Chromium (`'showOpenFilePicker' in window`), support **Open & Save in place** (`Cmd/Ctrl+S` writes back to disk handle), keeping plain Download as the universal fallback.

**Phase 3 Exit Check**: All cleanup transforms pass unit tests on 20+ real messy ChatGPT/Claude/Gemini fixtures; typical cleanup takes `< 30s`.

---

### Phase 4: Multi-Document & Polish (~2 weeks)

1. **Multi-Document Workspace**:
   - Document switcher (tabs on desktop, drawer/list with search on mobile) backed by IndexedDB `documents` store.
   - New, duplicate, rename, delete (with undo toast).
2. **Local Version History**:
   - Periodic & pre-cleanup snapshots stored in IndexedDB (`snapshots` store, capped e.g. last 20 per doc) with diff & restore.
3. **Settings Modal**:
   - Font family (system sans / mono), font size, line wrap, line numbers, optional Vim keymap (`@replit/codemirror-vim` lazy-loaded), preview width/style, theme override.
4. **Mobile & Accessibility Pass**:
   - `visualViewport` handling so sticky formatting bar sits cleanly above iOS/Android virtual keyboard.
   - Full keyboard navigation, ARIA labels, focus trapping in modals, WCAG AA contrast check on blue/white/black tokens.
5. **Exports & i18n**:
   - Print-ready `@media print` stylesheet for clean **Export to PDF** via browser print.
   - **Standalone HTML Export** (bundles rendered Markdown + embedded minimal CSS in a single `.html` file).
   - Lightweight i18n dictionary scaffolding (`en` default).

**Phase 4 Exit Check**: Manual QA pass across Chrome (desktop + Android), Safari (macOS + iOS), and Firefox; Lighthouse Accessibility >= 95.

---

### Phase 5: Stretch & Post-MVP
- **Cloud Drive Connectors**: OAuth PKCE client-only connectors for Google Drive, Dropbox, and OneDrive (no backend; tokens stay in browser memory/storage).
- **sintaks.dev AI Gateway Integration**: Optional "Ask AI to fix / rewrite / convert" action wired to the user's `sintaks.dev` AI Gateway endpoint or API key.
- **Mermaid & KaTeX**: Lazy-loaded preview plugins for diagrams and math blocks.
- **Script-enabled HTML Preview Toggle**: Off by default; explicit confirmation modal before relaxing `<iframe sandbox>` for interactive HTML demos.
- **Browser Extension / Bookmarklet**: One-click "Open in editor.sintaks.dev" from AI chat tabs.

---

## 4. Verification & Quality Gates

| Gate | Tool | When | Target |
|---|---|---|---|
| Type safety | `tsc --noEmit` | Every commit / CI | 0 errors |
| Unit tests | Vitest | Every commit / CI | 100% pass on round-trip, HTML split/reassemble, AI cleanup |
| Bundle budget | `scripts/check-bundle-size.mjs` | Every build / CI | Core initial JS `< 250 KB` gzipped |
| E2E & Offline | Playwright | Every PR / release | Edit, sync, reload recovery, offline mode, download on desktop & mobile |
| PWA & Perf | Lighthouse CI | Phase 2+ | Performance >= 90, PWA = pass, A11y >= 90 |

---

## 5. Immediate Next Steps (Phase 0 Kickoff)

1. Confirm whether to scaffold directly in `/Users/r.eka.putra.suherman/Project/opencode` or initialize a `git` repo here named `sintaksdev-markdown-editor` (currently `Is directory a git repo: no`).
2. Share the exact sintaks.dev blue hex value(s) and SVG logo if ready (otherwise we start with clean blue/white/black placeholder tokens in `src/styles/tokens.css` that are trivial to swap).
3. Run Phase 0: scaffold Vite + Preact + TypeScript, add MIT `LICENSE` + CI, and execute the Tiptap round-trip + HugeRTE/SunEditor spikes.
