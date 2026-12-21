import { describe, expect, it } from 'vitest';
import {
  MAX_EMBED_BYTES,
  fileToDataUrl,
  formatBytes,
  imageFileToEmbed,
  isTextDocument,
  mediaFromDataTransfer,
  mediaKindOf,
  mediaSnippet,
} from '../../src/lib/media';

const makeFile = (name: string, type: string, content = 'data'): File =>
  new File([content], name, { type });

describe('mediaKindOf', () => {
  it('classifies by MIME type', () => {
    expect(mediaKindOf(makeFile('a.png', 'image/png'))).toBe('image');
    expect(mediaKindOf(makeFile('a.mp4', 'video/mp4'))).toBe('video');
    expect(mediaKindOf(makeFile('a.mp3', 'audio/mpeg'))).toBe('audio');
  });

  it('falls back to the extension when the type is missing', () => {
    expect(mediaKindOf(makeFile('photo.webp', ''))).toBe('image');
    expect(mediaKindOf(makeFile('clip.webm', ''))).toBe('video');
    expect(mediaKindOf(makeFile('voice.ogg', ''))).toBe('audio');
  });

  it('rejects non-media files', () => {
    expect(mediaKindOf(makeFile('notes.md', 'text/markdown'))).toBeNull();
    expect(mediaKindOf(makeFile('archive.zip', 'application/zip'))).toBeNull();
  });
});

describe('isTextDocument', () => {
  it('accepts markdown and html documents', () => {
    expect(isTextDocument(makeFile('a.md', ''))).toBe(true);
    expect(isTextDocument(makeFile('a.html', ''))).toBe(true);
    expect(isTextDocument(makeFile('a.txt', 'text/plain'))).toBe(true);
  });

  it('rejects media files', () => {
    expect(isTextDocument(makeFile('a.png', 'image/png'))).toBe(false);
  });
});

describe('fileToDataUrl', () => {
  it('encodes a file as a data URL', async () => {
    const url = await fileToDataUrl(makeFile('a.txt', 'text/plain', 'hello'));
    expect(url.startsWith('data:text/plain;base64,')).toBe(true);
    expect(atob(url.split(',')[1] ?? '')).toBe('hello');
  });
});

describe('mediaSnippet', () => {
  const image = { kind: 'image' as const, src: 'data:image/png;base64,AAA', alt: 'a "quoted" name' };
  const video = { kind: 'video' as const, src: 'data:video/mp4;base64,BBB', alt: 'clip' };
  const audio = { kind: 'audio' as const, src: 'data:audio/mpeg;base64,CCC', alt: 'voice' };

  it('writes markdown images', () => {
    expect(mediaSnippet(image, 'markdown')).toBe('![a "quoted" name](data:image/png;base64,AAA)');
  });

  it('writes html images with escaped attributes', () => {
    expect(mediaSnippet(image, 'html')).toBe(
      '<img src="data:image/png;base64,AAA" alt="a &quot;quoted&quot; name">',
    );
  });

  it('writes video and audio tags', () => {
    expect(mediaSnippet(video, 'markdown')).toContain('<video controls src="data:video/mp4;base64,BBB">');
    expect(mediaSnippet(audio, 'html')).toContain('<audio controls src="data:audio/mpeg;base64,CCC">');
  });

  it('strips brackets from markdown alt text', () => {
    expect(mediaSnippet({ ...image, alt: 'a [b] c' }, 'markdown')).toContain('![a b c]');
  });
});

describe('imageFileToEmbed', () => {
  it('returns an embed for a valid image', async () => {
    const result = await imageFileToEmbed(makeFile('my-photo.png', 'image/png', 'x'));
    expect('embed' in result).toBe(true);
    if ('embed' in result) {
      expect(result.embed.kind).toBe('image');
      expect(result.embed.src.startsWith('data:image/png')).toBe(true);
      expect(result.embed.alt).toBe('my photo');
    }
  });

  it('rejects oversized files', async () => {
    const big = makeFile('big.png', 'image/png', 'x'.repeat(MAX_EMBED_BYTES + 1));
    const result = await imageFileToEmbed(big);
    expect('error' in result).toBe(true);
    if ('error' in result) expect(result.error).toContain(formatBytes(MAX_EMBED_BYTES));
  });

  it('rejects non-media files', async () => {
    const result = await imageFileToEmbed(makeFile('notes.md', 'text/markdown'));
    expect('error' in result).toBe(true);
  });
});

describe('mediaFromDataTransfer', () => {
  it('returns media files and ignores text', () => {
    const data = {
      files: [makeFile('a.png', 'image/png'), makeFile('b.md', 'text/markdown')],
      items: [],
    } as unknown as DataTransfer;
    expect(mediaFromDataTransfer(data).map((file) => file.name)).toEqual(['a.png']);
  });

  it('returns an empty list without data', () => {
    expect(mediaFromDataTransfer(null)).toEqual([]);
  });
});
