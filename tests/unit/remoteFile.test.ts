import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_REMOTE_BYTES,
  extractUrlFromLocation,
  fetchRemoteFile,
  filenameFromUrl,
  normalizeRawUrl,
  validateRemoteUrl,
} from '../../src/lib/remoteFile';

describe('extractUrlFromLocation', () => {
  it('reads ?url= query parameter', () => {
    expect(
      extractUrlFromLocation({
        pathname: '/',
        search: '?url=https%3A%2F%2Fexample.com%2FREADME.md',
        hash: '',
      }),
    ).toBe('https://example.com/README.md');
  });

  it('ignores PWA share target (?share=1)', () => {
    expect(
      extractUrlFromLocation({
        pathname: '/',
        search: '?share=1&url=https%3A%2F%2Fexample.com%2Fpost',
        hash: '',
      }),
    ).toBeNull();
  });

  it('reads path-prefixed URLs including collapsed double slash', () => {
    expect(
      extractUrlFromLocation({
        pathname: '/https://example.com/docs/guide.md',
        search: '',
        hash: '',
      }),
    ).toBe('https://example.com/docs/guide.md');

    expect(
      extractUrlFromLocation({
        pathname: '/https:/example.com/docs/guide.md',
        search: '?token=abc',
        hash: '#intro',
      }),
    ).toBe('https://example.com/docs/guide.md?token=abc#intro');
  });

  it('returns null for normal paths', () => {
    expect(extractUrlFromLocation({ pathname: '/', search: '', hash: '' })).toBeNull();
    expect(extractUrlFromLocation({ pathname: '/about', search: '', hash: '' })).toBeNull();
  });
});

describe('validateRemoteUrl', () => {
  it('accepts http and https URLs and bare hostnames', () => {
    const full = validateRemoteUrl('https://example.com/a.md');
    expect(full instanceof URL && full.href).toBe('https://example.com/a.md');

    const bare = validateRemoteUrl('github.com/user/repo/blob/main/README.md');
    expect(bare instanceof URL && bare.href).toBe(
      'https://github.com/user/repo/blob/main/README.md',
    );
  });

  it('rejects empty, invalid, and non-http protocols', () => {
    expect(validateRemoteUrl('')).toEqual({ error: 'Enter a URL to load.' });
    expect(validateRemoteUrl('not a url')).toEqual({
      error: 'Enter a valid http or https URL.',
    });
    expect(validateRemoteUrl('javascript:alert(1)')).toEqual({
      error: 'Only http and https URLs are supported.',
    });
    expect(validateRemoteUrl('data:text/plain,hi')).toEqual({
      error: 'Only http and https URLs are supported.',
    });
  });
});

describe('normalizeRawUrl', () => {
  it('converts GitHub blob URLs to raw.githubusercontent.com', () => {
    expect(
      normalizeRawUrl(new URL('https://github.com/sintaksdev/markdown-editor/blob/main/README.md')),
    ).toBe('https://raw.githubusercontent.com/sintaksdev/markdown-editor/main/README.md');
  });

  it('converts GitLab blob URLs to raw URLs', () => {
    expect(
      normalizeRawUrl(new URL('https://gitlab.com/group/project/-/blob/main/docs/index.md')),
    ).toBe('https://gitlab.com/group/project/-/raw/main/docs/index.md');
  });

  it('leaves other URLs unchanged', () => {
    expect(normalizeRawUrl(new URL('https://example.com/notes.md'))).toBe(
      'https://example.com/notes.md',
    );
  });
});

describe('filenameFromUrl', () => {
  it('extracts and decodes the filename', () => {
    expect(filenameFromUrl('https://example.com/docs/My%20Note.md')).toBe('My Note.md');
    expect(filenameFromUrl('https://example.com/page.html')).toBe('page.html');
  });

  it('falls back based on content-type when missing', () => {
    expect(filenameFromUrl('https://example.com/', 'text/html; charset=utf-8')).toBe('remote.html');
    expect(filenameFromUrl('https://example.com/', 'text/plain')).toBe('remote.md');
  });
});

describe('fetchRemoteFile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads a remote Markdown file with cors and omitted credentials', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('# Hello from URL', {
        status: 200,
        headers: { 'content-type': 'text/markdown; charset=utf-8' },
      }),
    );

    const result = await fetchRemoteFile(
      'https://github.com/sintaksdev/markdown-editor/blob/main/README.md',
    );
    expect(result).toEqual({
      name: 'README.md',
      content: '# Hello from URL',
      url: 'https://raw.githubusercontent.com/sintaksdev/markdown-editor/main/README.md',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://raw.githubusercontent.com/sintaksdev/markdown-editor/main/README.md',
      expect.objectContaining({ mode: 'cors', credentials: 'omit' }),
    );
  });

  it('returns clear errors for HTTP failure, binary files, oversized files, and empty text', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('Missing', { status: 404 }))
      .mockResolvedValueOnce(
        new Response('bin', { status: 200, headers: { 'content-type': 'application/pdf' } }),
      )
      .mockResolvedValueOnce(
        new Response('x', {
          status: 200,
          headers: { 'content-length': String(MAX_REMOTE_BYTES + 1) },
        }),
      )
      .mockResolvedValueOnce(new Response('   ', { status: 200 }));

    expect(await fetchRemoteFile('https://example.com/404.md')).toEqual({
      error: 'Could not load file (HTTP 404).',
    });
    expect(await fetchRemoteFile('https://example.com/doc.pdf')).toEqual({
      error: 'This link points to a binary file instead of Markdown or HTML text.',
    });
    expect(await fetchRemoteFile('https://example.com/huge.md')).toEqual({
      error: 'File is too large (over 5 MB).',
    });
    expect(await fetchRemoteFile('https://example.com/empty.md')).toEqual({
      error: 'The URL returned an empty file.',
    });
  });

  it('returns a helpful CORS/network error when fetch rejects', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const result = await fetchRemoteFile('https://example.com/blocked.md');
    expect('error' in result && result.error).toContain('CORS');
  });
});
