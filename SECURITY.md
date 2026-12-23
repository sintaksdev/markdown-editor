# Security Policy

## Scope

The editor runs entirely in the browser. There is no backend and no account
system. The only outbound request is an anonymous page-view count from
Cloudflare Web Analytics, injected at the CDN edge rather than by this
repository. The main security surface is content rendering:

- Markdown preview is sanitized with DOMPurify.
- HTML preview runs in a sandboxed iframe with a strict Content Security
  Policy; scripts are never executed.
- Mermaid diagrams render with `securityLevel: 'strict'`.
- Remote media in HTML previews is blocked unless the user explicitly opts in.
- No document content, file name, or linked document URL is ever sent to
  analytics. A `?url=` value is stripped from the address bar by an inline
  script before any deferred script reads the location.

## Reporting a vulnerability

If you find a way for crafted Markdown or HTML to execute scripts, exfiltrate
document content, or escape the preview sandbox, please report it privately:

- Email **info@sintaks.dev** with a description and a minimal reproducing
  sample document, or
- Use GitHub's
  [private vulnerability reporting](https://github.com/sintaksdev/markdown-editor/security/advisories/new).

Please do not open public issues for security problems. We aim to acknowledge
reports within a few days and will credit reporters in the fix release notes
unless you prefer otherwise.

## Supported versions

Only the latest deployment at <https://markdown.ai.id> and the `main` branch
receive fixes. The app is a static client-side build; users always receive
the latest version through the service worker update flow.
