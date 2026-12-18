#!/usr/bin/env node
/**
 * Generates the PWA PNG icons without adding an image dependency.
 * Rasterizes a rounded brand square with a "</>" mark using 4x supersampling.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const OUT = join('public', 'icons');
mkdirSync(OUT, { recursive: true });

const BRAND = [0x00, 0x62, 0xe1];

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
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  const x = ax + t * dx;
  const y = ay + t * dy;
  return Math.hypot(px - x, py - y);
};

const makeIcon = ({ size, background, safeArea }) => {
  const samples = 4;
  const scale = (value) => value * safeArea;

  const glyph = (x, y) => {
    // Two chevrons "<" and ">" plus a baseline, in normalized glyph space.
    const left = [
      [scale(0.28), scale(0.36)],
      [scale(0.18), scale(0.5)],
      [scale(0.28), scale(0.64)],
    ];
    const right = [
      [scale(0.72), scale(0.36)],
      [scale(0.82), scale(0.5)],
      [scale(0.72), scale(0.64)],
    ];
    const width = scale(0.032);

    for (const path of [left, right]) {
      for (let index = 0; index < path.length - 1; index += 1) {
        const [ax, ay] = path[index];
        const [bx, by] = path[index + 1];
        if (segmentDistance(x, y, ax, ay, bx, by) <= width) return true;
      }
    }

    const barY = scale(0.74);
    const barHalf = scale(0.02);
    if (y >= barY - barHalf && y <= barY + barHalf && x >= scale(0.32) && x <= scale(0.68)) {
      return true;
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

        const onBackground = background === 'square'
          ? true
          : insideRoundedRect(x, y, 0.04, 0.04, 0.96, 0.96, 0.2);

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
    if (a === 0) return [0, 0, 0, 0];
    const coverage = a / total;
    return [
      Math.round(r / (total * coverage)),
      Math.round(g / (total * coverage)),
      Math.round(b / (total * coverage)),
      Math.round(coverage),
    ];
  });
};

const write = (name, buffer) => {
  writeFileSync(join(OUT, name), buffer);
  console.log(`wrote public/icons/${name} (${(buffer.length / 1024).toFixed(1)} kB)`);
};

write('icon-192.png', makeIcon({ size: 192, background: 'rounded', safeArea: 1 }));
write('icon-512.png', makeIcon({ size: 512, background: 'rounded', safeArea: 1 }));
write(
  'icon-maskable-512.png',
  makeIcon({ size: 512, background: 'square', safeArea: 0.78 }),
);
