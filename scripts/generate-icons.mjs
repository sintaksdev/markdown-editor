#!/usr/bin/env node
/**
 * Generates the PWA PNG icons without adding an image dependency.
 * Rasterizes the sintaks.dev mark from https://www.sintaks.dev/sintaks-logo.svg
 * with 4x supersampling so install icons match the site and the toolbar.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const OUT = join('public', 'icons');
mkdirSync(OUT, { recursive: true });

const BRAND = [0x00, 0x52, 0xbe];

// Same #MD geometry as public/favicon.svg: a full 64 unit square with a 14 unit radius.
const MARK = { inset: 0, scale: 1, stroke: 3.6, radius: 14 };
const D_ARC = (() => {
  const pts = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = -Math.PI / 2 + (Math.PI * i) / 16;
    pts.push([48.5 + 6.5 * Math.cos(t), 32 + 9 * Math.sin(t)]);
  }
  return pts;
})();
const STROKES = [
  // #
  [
    [13.2, 23],
    [11.6, 41],
  ],
  [
    [18.6, 23],
    [17, 41],
  ],
  [
    [9, 28.5],
    [21.2, 28.5],
  ],
  [
    [8.8, 35.5],
    [21, 35.5],
  ],
  // M
  [
    [26, 41],
    [26, 23],
    [32.5, 33],
    [39, 23],
    [39, 41],
  ],
  // D
  [[44.5, 41], [44.5, 23], ...D_ARC, [44.5, 41]],
];
const norm = (value) => (MARK.inset + MARK.scale * value) / 64;
const strokeHalf = (MARK.stroke * MARK.scale) / 64 / 2;
const markInset = MARK.inset / 64;
const markOutset = (MARK.inset + MARK.scale * 64) / 64;
const markRadius = (MARK.radius * MARK.scale) / 64;
const shrink = (value, safeArea) => 0.5 + (value - 0.5) * safeArea;

const crcTable = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

const crc32 = (buffer) => {
  let crc = -1;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
};

const encodePng = (size, pixel) => {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let offset = 0;
  for (let y = 0; y < size; y += 1) {
    raw[offset] = 0;
    offset += 1;
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = pixel(x, y);
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = a;
      offset += 4;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const insideRoundedRect = (x, y, x0, y0, x1, y1, radius) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + radius), x1 - radius);
  const cy = Math.min(Math.max(y, y0 + radius), y1 - radius);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
};

const segmentDistance = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  const x = ax + t * dx;
  const y = ay + t * dy;
  return Math.hypot(px - x, py - y);
};

const makeIcon = ({ size, background, safeArea }) => {
  const samples = 4;

  const glyph = (x, y) => {
    const half = strokeHalf * safeArea;
    for (const stroke of STROKES) {
      for (let index = 0; index < stroke.length - 1; index += 1) {
        const [ax, ay] = stroke[index];
        const [bx, by] = stroke[index + 1];
        const distance = segmentDistance(
          x,
          y,
          shrink(norm(ax), safeArea),
          shrink(norm(ay), safeArea),
          shrink(norm(bx), safeArea),
          shrink(norm(by), safeArea),
        );
        if (distance <= half) return true;
      }
    }
    return false;
  };

  return encodePng(size, (px, py) => {
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;

    for (let sy = 0; sy < samples; sy += 1) {
      for (let sx = 0; sx < samples; sx += 1) {
        const x = (px + (sx + 0.5) / samples) / size;
        const y = (py + (sy + 0.5) / samples) / size;

        const onBackground =
          background === 'square'
            ? true
            : insideRoundedRect(x, y, markInset, markInset, markOutset, markOutset, markRadius);

        if (!onBackground) continue;
        if (glyph(x, y)) {
          r += 255;
          g += 255;
          b += 255;
        } else {
          r += BRAND[0];
          g += BRAND[1];
          b += BRAND[2];
        }
        a += 255;
      }
    }

    const total = samples * samples;
    const covered = a / 255;
    if (covered === 0) return [0, 0, 0, 0];
    return [
      Math.round(r / covered),
      Math.round(g / covered),
      Math.round(b / covered),
      Math.round((covered / total) * 255),
    ];
  });
};

const write = (name, buffer) => {
  writeFileSync(join(OUT, name), buffer);
  console.log(`wrote public/icons/${name} (${(buffer.length / 1024).toFixed(1)} kB)`);
};

write('icon-192.png', makeIcon({ size: 192, background: 'rounded', safeArea: 1 }));
write('icon-512.png', makeIcon({ size: 512, background: 'rounded', safeArea: 1 }));
write('icon-maskable-512.png', makeIcon({ size: 512, background: 'square', safeArea: 0.78 }));
