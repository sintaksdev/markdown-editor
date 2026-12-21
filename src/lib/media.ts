import type { DocType } from './types';

export type MediaKind = 'image' | 'video' | 'audio';

/** Embeds above this size are rejected: data URLs inflate ~33% and live in IndexedDB. */
export const MAX_EMBED_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, MediaKind> = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  avif: 'image',
  svg: 'image',
  bmp: 'image',
  mp4: 'video',
  webm: 'video',
  ogv: 'video',
  mov: 'video',
  mp3: 'audio',
  wav: 'audio',
  ogg: 'audio',
  m4a: 'audio',
  flac: 'audio',
};

const extensionOf = (name: string): string => name.split('.').pop()?.toLowerCase() ?? '';

export const mediaKindOf = (file: File): MediaKind | null => {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  return EXTENSIONS[extensionOf(file.name)] ?? null;
};

export const isTextDocument = (file: File): boolean =>
  /^text\//.test(file.type) ||
  /\.(md|markdown|mdown|txt|html?|css|json|ya?ml|xml|js|jsx|ts|tsx|py|go|rs|sql)$/i.test(file.name);

export const formatBytes = (bytes: number): string =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} kB`;

export const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

export const mediaFromDataTransfer = (data: DataTransfer | null): File[] => {
  if (!data) return [];
  const files = Array.from(data.files).filter((file) => mediaKindOf(file) !== null);
  if (files.length > 0) return files;

  return Array.from(data.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null && mediaKindOf(file) !== null);
};

export const escapeAttribute = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export interface MediaEmbed {
  kind: MediaKind;
  src: string;
  alt: string;
}

const markdownAlt = (alt: string): string => alt.replace(/[[\]]/g, '').trim() || 'media';

/** Markdown/HTML snippet used when a media file is inserted into the source editor. */
export const mediaSnippet = (embed: MediaEmbed, type: DocType): string => {
  const alt = escapeAttribute(embed.alt);
  if (type === 'html') {
    if (embed.kind === 'image') return `<img src="${escapeAttribute(embed.src)}" alt="${alt}">`;
    return `<${embed.kind} controls src="${escapeAttribute(embed.src)}"></${embed.kind}>`;
  }

  if (embed.kind === 'image') return `![${markdownAlt(embed.alt)}](${embed.src})`;
  return `<${embed.kind} controls src="${escapeAttribute(embed.src)}"></${embed.kind}>`;
};

export const imageFileToEmbed = async (
  file: File,
): Promise<{ embed: MediaEmbed } | { error: string }> => {
  const kind = mediaKindOf(file);
  if (!kind) return { error: `${file.name} is not an image, video, or audio file.` };
  if (file.size > MAX_EMBED_BYTES) {
    return {
      error: `${file.name} is ${formatBytes(file.size)}. Embeds are limited to ${formatBytes(MAX_EMBED_BYTES)}.`,
    };
  }
  const src = await fileToDataUrl(file);
  const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return { embed: { kind, src, alt: alt || 'pasted media' } };
};

export const pickMediaFile = (): Promise<File | null> =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,video/*,audio/*';
    input.style.display = 'none';

    let settled = false;
    const finish = (value: File | null) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(value);
    };

    input.addEventListener('change', () => finish(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => finish(null));
    document.body.append(input);
    input.click();
  });
