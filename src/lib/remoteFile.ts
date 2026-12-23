export const MAX_REMOTE_BYTES = 5 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 15_000;

export interface FetchedRemoteFile {
  name: string;
  content: string;
  url: string;
}

const BARE_HOST_RE = /^[\w-]+(\.[\w-]+)+([/?#]|$)/;
const PATH_URL_RE = /^\/(https?):\/{1,2}(.+)$/i;
const BINARY_TYPE_RE =
  /^(image|audio|video|font)\/|application\/(pdf|octet-stream|zip|gzip|x-tar|x-7z-compressed)/i;

/**
 * Extracts a remote document URL from `?url=...` or a path prefix such as
 * `/https://example.com/README.md` (including collapsed `/https:/...`).
 * Leaves the PWA share target (`?share=1`) untouched.
 */
export const extractUrlFromLocation = (
  location: Pick<Location, 'pathname' | 'search' | 'hash'>,
): string | null => {
  const params = new URLSearchParams(location.search);
  if (params.get('share') === '1') return null;

  const queryUrl = params.get('url')?.trim();
  if (queryUrl) return queryUrl;

  const match = location.pathname.match(PATH_URL_RE);
  if (match) {
    const [, scheme, rest] = match;
    if (scheme && rest) {
      return `${scheme.toLowerCase()}://${rest}${location.search}${location.hash}`;
    }
  }

  return null;
};

export const validateRemoteUrl = (raw: string): URL | { error: string } => {
  const trimmed = raw.trim();
  if (!trimmed) return { error: 'Enter a URL to load.' };

  const candidate = BARE_HOST_RE.test(trimmed) ? `https://${trimmed}` : trimmed;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { error: 'Enter a valid http or https URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Only http and https URLs are supported.' };
  }

  return parsed;
};

/** Rewrites common repository blob URLs to their raw text endpoints. */
export const normalizeRawUrl = (url: URL): string => {
  if (url.hostname === 'github.com' || url.hostname === 'www.github.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 5 && parts[2] === 'blob') {
      const [owner, repo, , ...rest] = parts;
      return `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join('/')}`;
    }
  }

  if (url.hostname === 'gitlab.com' || url.hostname === 'www.gitlab.com') {
    const marker = '/-/blob/';
    const index = url.pathname.indexOf(marker);
    if (index > 0) {
      const rawPath = `${url.pathname.slice(0, index)}/-/raw/${url.pathname.slice(index + marker.length)}`;
      return `https://gitlab.com${rawPath}`;
    }
  }

  return url.toString();
};

export const filenameFromUrl = (urlString: string, contentType?: string | null): string => {
  const fallback = contentType?.toLowerCase().includes('text/html') ? 'remote.html' : 'remote.md';
  try {
    const parsed = new URL(urlString);
    const segment = parsed.pathname.split('/').filter(Boolean).pop();
    if (!segment) return fallback;
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      // keep raw segment if percent-encoding is malformed
    }
    const cleaned = decoded.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 120);
    if (!cleaned) return fallback;
    return /\.[a-z0-9]+$/i.test(cleaned) ? cleaned : `${cleaned}${fallback.slice(fallback.indexOf('.'))}`;
  } catch {
    return fallback;
  }
};

const isBinaryContentType = (contentType: string | null): boolean => {
  if (!contentType) return false;
  const base = contentType.split(';')[0]?.trim() ?? '';
  return BINARY_TYPE_RE.test(base);
};

export const fetchRemoteFile = async (
  rawUrl: string,
  externalSignal?: AbortSignal,
): Promise<FetchedRemoteFile | { error: string }> => {
  const validated = validateRemoteUrl(rawUrl);
  if ('error' in validated) return validated;

  const targetUrl = normalizeRawUrl(validated);
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      mode: 'cors',
      credentials: 'omit',
    });

    if (!response.ok) {
      return { error: `Could not load file (HTTP ${response.status}).` };
    }

    const contentType = response.headers.get('content-type');
    if (isBinaryContentType(contentType)) {
      return { error: 'This link points to a binary file instead of Markdown or HTML text.' };
    }

    const contentLength = Number(response.headers.get('content-length') ?? 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_REMOTE_BYTES) {
      return { error: 'File is too large (over 5 MB).' };
    }

    const content = await response.text();
    const byteSize = new TextEncoder().encode(content).byteLength;
    if (byteSize > MAX_REMOTE_BYTES) {
      return { error: 'File is too large (over 5 MB).' };
    }

    if (!content.trim()) {
      return { error: 'The URL returned an empty file.' };
    }

    return {
      name: filenameFromUrl(response.url || targetUrl, contentType),
      content,
      url: response.url || targetUrl,
    };
  } catch (err) {
    if (timedOut) return { error: 'Loading timed out. Please try again.' };
    if (externalSignal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      return { error: 'Loading was cancelled.' };
    }
    return {
      error:
        'Could not fetch this URL. The server may block cross-origin requests (CORS) or be unreachable.',
    };
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
};
