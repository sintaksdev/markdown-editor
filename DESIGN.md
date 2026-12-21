# DESIGN — sintaks.dev shared tokens

These tokens are the single design source for the landing, portal, and docs surfaces. Extract a shared package only when two consumers exist; until then each repo carries this file verbatim.

## Localization

Primary market is Indonesia. Every public surface ships two locales on separate paths:

- `/id/...` — Bahasa Indonesia (default locale; the market's primary language)
- `/en/...` — English (secondary)

`/id` and `/en` are always explicit path prefixes — never cookie/IP/browser negotiation for canonical URLs — so every localized page is crawlable and linkable. Cross-locale equivalents are linked with `hreflang` alternates and `x-default` points at `/id`.

### Indonesian voice

Write for Indonesian developers, not a government circular:

- Register: casual-professional tech Indonesian — the way engineers actually talk in Discord/WhatsApp groups.
- Use `kamu`, never `Anda`. `Anda` is banned: it reads bureaucratic and creates distance.
- Direct imperatives: "Top up saldo", "Buat API key", "Panggil endpoint ini" — not "Silakan lakukan top up", "Anda dapat membuat".
- Keep established loanwords in English where Indonesian devs use them: API key, top up, saldo/balance, endpoint, deploy, pricing, SDK, dashboard. Don't force translations like "kunci antarmuka pemrograman aplikasi".
- Short sentences. Concrete verbs. No filler like "dengan mudah", "solusi terbaik", "terdepan".
- Numbers/money in Indonesian format where shown as prose (Rp10.000), code stays as-is.

### English voice

Direct, technical, zero marketing hype. Same sentence-length discipline.

## SEO (public surfaces: landing, docs)

- Output must be crawlable HTML: all meaningful content server-rendered into the static build. No client-side-rendered content that robots can't see.
- Per page: `<title>`, `<meta name="description">`, canonical URL, `hreflang` alternates (`id`, `en`, `x-default`), Open Graph + Twitter card tags, `og:locale` / `og:locale:alternate`.
- `robots.txt` + sitemap with localized URLs. `site` configured in every Astro config.
- Semantic HTML: one `<h1>`, logical heading order, real `<a>`/`<button>`, descriptive alt text.
- Portal is authenticated product surface, not marketing: `noindex` is acceptable there; locale paths exist for UX consistency, not crawl ranking.

## Responsive

- Mobile-first. Design and QA at 375px, 768px, and ≥1280px.
- No horizontal scroll at any width; tables switch to stacked/card layouts or horizontal-scroll containers with visible affordance on mobile.
- Touch targets ≥44px; tap targets not smaller than their text label.
- Nav collapses to a reachable menu under `md`; content never relies on hover to reveal.
- Code blocks scroll internally on narrow viewports — never overflow the page.

## Color

Light-first theme (`sintaks`). Neutrals are tinted toward the brand blue; pure `#000`/`#fff` are never used.

| Role | Value |
|---|---|
| `primary` | `#0062e1` (oklch ≈ 0.52 0.21 258) |
| `primary-content` | `#ffffff` tinted `oklch(0.985 0.004 258)` |
| `base-100` | `oklch(0.985 0.004 258)` near-white, blue-tinted |
| `base-200` | `oklch(0.955 0.008 258)` |
| `base-300` | `oklch(0.905 0.012 258)` |
| `base-content` | `#14181f` (oklch ≈ 0.20 0.02 260) |
| `neutral` | `#14181f` |
| `neutral-content` | near-white |
| `accent` | restrained; default to primary |
| `success` | `oklch(0.65 0.16 155)` |
| `error` | `oklch(0.58 0.20 25)` |
| `warning` | `oklch(0.75 0.15 75)` |
| `info` | `oklch(0.60 0.14 230)` |

Color strategy: Restrained — tinted neutrals carry the surface; brand blue is the single accent for actions, links, and key data.

## Typography

- Official UI/body font: Plus Jakarta Sans Variable; body line length capped at 65–75ch.
- Code/API examples: monospace block on `base-200`, never inline prose styling.
- Scale ratio ≥ 1.25 between steps; hero headline is the only display size.
- Use Plus Jakarta Sans consistently across landing, portal, and docs. Use weight contrast and tracking for hierarchy instead of mixing display fonts.

## Design laws

These are hard rules, not suggestions:

- **No ornamental badges.** Do not wrap ordinary product copy in pills, status chips, or rounded labels unless it represents a real state or selectable control. The header has only the wordmark; the hero uses a plain text eyebrow.
- **No emoji in UI.** Icons are inline SVGs (`stroke="currentColor"`), including status indicators in alerts and admin surfaces. Locale switchers are text-only controls (`ID` / `EN`), never flag emoji.
- **No em dashes in copy.** Use colons, commas, or periods. (Also not `--`.)
- **Landing finishes on a committed blue band.** The final CTA section is a `bg-primary` band with `primary-content` type — the single saturated moment on the page. Everything before it stays restrained.
- **Product surfaces load with skeletons, not spinners-in-content.** Balance/stat cards use `CardSkeleton`; tables use `TableSkeleton` (daisyUI `skeleton`). Spinners are reserved for form submission buttons.
- **Network failures show localized copy**, never raw `Failed to fetch`.
- **The terminal is the hero object.** On the landing, the dark `#14181f` terminal with window dots, tabs, and status footer is the product's physical object; nothing else on the page fights it for attention.

## Components (daisyUI theme `sintaks`)

- `btn-primary` is the single action color; secondary actions use `btn-ghost`/`btn-outline`.
- Badges for status (`badge-outline`, `badge-success`, `badge-error`).
- Tables over cards for usage history and transaction lists (with mobile fallback per Responsive rules).
- Locale switcher lives in the navbar on every surface; it swaps the path prefix, preserving the current page.
- No side-stripe borders, no gradient text, no glassmorphism, no identical icon-card grids, no modal-first flows (inline progressive disclosure).

## Illustration

The landing uses a technical field-notes illustration system, not generic stock art or repeated icon cards:

- Hero terminal is the dominant product object.
- Features use a signal strip: request, local payment, IDR balance, audit.
- Workflow uses a checkpoint route map.
- Model catalog uses a small model constellation.
- Pricing uses an IDR ledger mark.
- Final CTA uses an abstract QR/payment mark.

Illustrations are inline SVG, `aria-hidden`, token-colored, and static. They must support the section's idea, never carry information that exists only in the graphic. Keep them lightweight so Astro output remains static and fast.

## Motion

- Exponential ease-out only (`ease-out-quart`); no bounce/elastic. Keep the landing nearly static.

## Design QA checklist

Before shipping any surface change:

1. Screenshot at 375px, 768px, 1280px — both locales on at least one page per surface.
2. Check consistent spacing rhythm (section padding, card gaps, list gaps — same scale values, no one-off pixel values).
3. Check color usage: only theme tokens; no raw hex in components; primary reserved for actions/links.
4. Check keyboard: tab order is logical, focus ring visible, skip link works.
5. Check rendered HTML contains content without JavaScript (view-source or curl).
6. Check `<title>`/description/hreflang/canonical per locale.

## Editor surface (editor.sintaks.dev)

- Tokens are implemented in `src/styles/tokens.css`; components never use raw hex values.
- This is a tool surface, not a marketing page: no hero, no ornamental badges, no gradient text.
- Light and dark themes are both first-class and follow the system setting by default.
- The logo is generated by `scripts/generate-logo.mjs` from the official
  `https://www.sintaks.dev/sintaks-logo.svg` geometry: the same inset and scale on the mark, the
  same Plus Jakarta Sans ExtraBold wordmark at 40 units with `-2` tracking, and the same
  `textLength="144"` compression on "Sintaks". `editor` sits under `Sintaks.dev` as the product
  line. `src/assets/sintaks-logo.svg` and `sintaks-mark.svg` are inlined by `src/components/Logo.tsx`
  so the wordmark uses the loaded font and the theme tokens; `public/sintaks-logo.svg` and
  `public/sintaks-mark.svg` are fixed-colour brand assets. Screens under 361 px get the mark alone.
- The favicon is the site's own `https://www.sintaks.dev/favicon.svg`, copied verbatim to
  `public/favicon.svg`. Install icons use the same full-bleed square and 14 unit radius through
  `scripts/generate-icons.mjs`. The logo keeps its own anchors (`#0052be`) instead of the UI
  `#0062e1`.
- Plus Jakarta Sans is the default typeface for every surface: interface, source editor, rich-text
  editor, and preview. Code blocks and inline code stay monospace. Users can switch the editor
  surfaces to monospace in settings without changing the interface font.
- Icons are inline SVGs from `src/components/Icon.tsx`, `stroke="currentColor"`, never emoji.
- Touch targets stay at or above 44 px on mobile; the mode switcher and format bar sit above the
  virtual keyboard.
- No em dashes in UI copy.
