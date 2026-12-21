# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.1.0] - 2026-12-21

First public release. The editor is live at <https://markdown.ai.id>.

### Added

- Mermaid diagram rendering in preview, theme-aware and offline-capable
- KaTeX math rendering for `$...$`, `$$...$$`, `\(...\)`, `\[...\]`
- VS Code-style activity rail: Files, Edit, Export, Settings panels
- Copy as Markdown, rich HTML, or plain text
- Media embedding: images, video, audio via paste, drop, or picker (5 MB cap)
- Code block language retagging from the preview badge
- Searchable Markdown syntax help with one-click insert
- Shortcut registry that leaves browser-owned key combinations untouched
- Export menu replacing the single download button (copy, HTML, print/PDF)
- PWA install button in the toolbar
- Undo/redo in the main toolbar, routed to the focused pane
- Paste as plain text, paste as new document
- Vim keymap option and preview width setting
- Mobile virtual keyboard handling via visualViewport
- Automated axe accessibility checks in the end-to-end suite

### Fixed

- Offline lazy-loading: the preview and rich editors now load without a
  network after install (preload-chain chunks added to the service worker
  precache)
- Source/rich feedback loop that could freeze the renderer, fixed with an
  origin-tagged content sync model
- Capitalized ` ```Mermaid ` fences now render
- Split-view pane alignment, task checkbox alignment, gutter typography

[Unreleased]: https://github.com/sintaksdev/markdown-editor/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/sintaksdev/markdown-editor/releases/tag/v0.1.0
