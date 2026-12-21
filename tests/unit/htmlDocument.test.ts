import { describe, expect, it } from 'vitest';
import fullDocument from '../fixtures/full-document.html?raw';
import {
  buildSandboxedHtml,
  isFullHtmlDocument,
  parseHtmlDocument,
  reassembleHtmlDocument,
} from '../../src/lib/htmlDocument';

describe('htmlDocument', () => {
  it('recognizes full documents and fragments', () => {
    expect(isFullHtmlDocument(fullDocument)).toBe(true);
    expect(isFullHtmlDocument('<p>fragment</p>')).toBe(false);
  });

  it('splits a full document into head and body parts', () => {
    const parts = parseHtmlDocument(fullDocument);
    expect(parts.isFullDocument).toBe(true);
    expect(parts.doctype.toLowerCase()).toContain('doctype html');
    expect(parts.headHtml).toContain('<title>Pricing demo</title>');
    expect(parts.headHtml).toContain('.price { color: #0062e1;');
    expect(parts.bodyAttributes).toContain('class="pricing-page"');
    expect(parts.bodyAttributes).toContain('data-theme="light"');
    expect(parts.bodyHtml).toContain('<h1 class="title">Pricing</h1>');
    expect(parts.bodyHtml).not.toContain('<style>');
  });

  it('round-trips body edits without losing the envelope', () => {
    const parts = parseHtmlDocument(fullDocument);
    const edited = reassembleHtmlDocument(parts, `${parts.bodyHtml}<p>Extra</p>`);
    expect(edited).toContain('<title>Pricing demo</title>');
    expect(edited).toContain('<style>');
    expect(edited).toContain('class="pricing-page"');
    expect(edited).toContain('<p>Extra</p>');
    expect(edited).not.toContain('<p>Extra</p></body></html><body');
  });

  it('keeps fragments untouched', () => {
    const parts = parseHtmlDocument('<p>hi</p>');
    expect(parts.isFullDocument).toBe(false);
    expect(reassembleHtmlDocument(parts, '<p>changed</p>')).toBe('<p>changed</p>');
  });

  it('wraps fragments in a sandboxed document with CSP', () => {
    const sandboxed = buildSandboxedHtml('<p>hi</p>');
    expect(sandboxed).toContain("default-src 'none'");
    expect(sandboxed).toContain('Content-Security-Policy');
    expect(sandboxed).toContain('<p>hi</p>');
  });

  it('injects CSP into full documents without dropping the head', () => {
    const sandboxed = buildSandboxedHtml(fullDocument);
    expect(sandboxed).toContain('Content-Security-Policy');
    expect(sandboxed).toContain('<title>Pricing demo</title>');
    expect(sandboxed).toContain('class="pricing-page"');
    expect(sandboxed).not.toContain('script-src');
  });

  it('only allows inline scripts when explicitly requested', () => {
    expect(buildSandboxedHtml('<p>x</p>', { allowScripts: true })).toContain("script-src 'unsafe-inline'");
    expect(buildSandboxedHtml('<p>x</p>')).not.toContain('script-src');
  });

  it('blocks remote media by default and allows it on request', () => {
    const strict = buildSandboxedHtml('<img src="https://example.com/a.png">');
    expect(strict).toContain("img-src data: blob:;");
    expect(strict).not.toContain('img-src data: blob: https:');

    const relaxed = buildSandboxedHtml('<img src="https://example.com/a.png">', {
      allowRemoteMedia: true,
    });
    expect(relaxed).toContain('img-src data: blob: https:');
    expect(relaxed).toContain('media-src data: blob: https:');
  });
});
