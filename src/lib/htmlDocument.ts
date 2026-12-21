export interface HtmlDocumentParts {
  isFullDocument: boolean;
  doctype: string;
  htmlAttributes: string;
  headHtml: string;
  bodyAttributes: string;
  bodyHtml: string;
}

const FULL_DOCUMENT = /<!doctype\s+html|<html[\s>]|<head[\s>]|<body[\s>]/i;
const DOCTYPE = /<!doctype[^>]*>/i;

export const isFullHtmlDocument = (content: string): boolean => FULL_DOCUMENT.test(content);

const serializeAttributes = (element: Element): string =>
  Array.from(element.attributes)
    .map((attribute) => ` ${attribute.name}="${attribute.value}"`)
    .join('');

/**
 * Splits HTML into the editable body plus the envelope that must survive a
 * visual edit (`<head>`, `<style>`, `<title>`, body/html attributes).
 * Fragments come back untouched so the HTML editor can still be used on
 * snippets that never had a document envelope.
 */
export const parseHtmlDocument = (content: string): HtmlDocumentParts => {
  if (!isFullHtmlDocument(content)) {
    return {
      isFullDocument: false,
      doctype: '',
      htmlAttributes: '',
      headHtml: '',
      bodyAttributes: '',
      bodyHtml: content,
    };
  }

  const doc = new DOMParser().parseFromString(content, 'text/html');
  const doctype = content.match(DOCTYPE)?.[0] ?? '<!doctype html>';

  return {
    isFullDocument: true,
    doctype,
    htmlAttributes: serializeAttributes(doc.documentElement),
    headHtml: doc.head?.innerHTML ?? '',
    bodyAttributes: doc.body ? serializeAttributes(doc.body) : '',
    bodyHtml: doc.body?.innerHTML ?? '',
  };
};

export const reassembleHtmlDocument = (parts: HtmlDocumentParts, bodyHtml: string): string => {
  if (!parts.isFullDocument) return bodyHtml;
  const head = parts.headHtml.trim() ? `<head>${parts.headHtml}</head>` : '';
  const newline = head ? '\n' : '';
  return [
    parts.doctype,
    `<html${parts.htmlAttributes}>${head}${newline}<body${parts.bodyAttributes}>${bodyHtml}</body>`,
    '</html>',
  ]
    .filter(Boolean)
    .join('\n');
};

const PREVIEW_BASE_CSS = `
:root { color-scheme: light dark; }
html, body { margin: 0; }
body {
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  font-size: 15px;
  line-height: 1.65;
  color: #14181f;
  background: #fcfdff;
  padding: 24px clamp(16px, 4vw, 44px) 40vh;
  overflow-wrap: break-word;
}
img, video, iframe, table { max-width: 100%; }
pre { overflow-x: auto; }
a { color: #0062e1; }
@media (prefers-color-scheme: dark) {
  body { color: #eef2f9; background: #0b0d11; }
  a { color: #60a5fa; }
}
`;

export interface SandboxOptions {
  allowScripts?: boolean;
  allowRemoteMedia?: boolean;
}

/**
 * Builds the `srcdoc` for the HTML preview iframe. Scripts and network access
 * stay blocked by the sandbox attribute plus this CSP; only inline styles,
 * data/blob media, and (when explicitly enabled) remote media are allowed so
 * AI-generated markup can render safely.
 */
export const buildSandboxedHtml = (content: string, options: SandboxOptions = {}): string => {
  const { allowScripts = false, allowRemoteMedia = false } = options;
  const remote = allowRemoteMedia ? ' https:' : '';
  const csp = [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    `img-src data: blob:${remote}`,
    'font-src data:',
    `media-src data: blob:${remote}`,
    allowScripts ? "script-src 'unsafe-inline'" : '',
  ]
    .filter(Boolean)
    .join('; ');

  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;

  if (!isFullHtmlDocument(content)) {
    return `<!doctype html><html><head><meta charset="utf-8">${cspMeta}<style>${PREVIEW_BASE_CSS}</style></head><body>${content}</body></html>`;
  }

  const parts = parseHtmlDocument(content);
  const headHtml = parts.headHtml;
  const withCsp = `${cspMeta}<style>${PREVIEW_BASE_CSS}</style>${headHtml}`;
  const htmlAttrs = parts.htmlAttributes || ' lang="en"';
  return [
    parts.doctype || '<!doctype html>',
    `<html${htmlAttrs}><head><meta charset="utf-8">${withCsp}</head><body${parts.bodyAttributes}>${parts.bodyHtml}</body></html>`,
  ].join('\n');
};
