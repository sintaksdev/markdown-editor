#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 250;
const DIST = 'dist';
const MANIFEST = join(DIST, '.vite', 'manifest.json');

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);

if (!entryKey) {
  console.error('No entry chunk found in the Vite manifest. Run `pnpm build` first.');
  process.exit(1);
}

const visited = new Set();
const files = [];

const visit = (key) => {
  if (!key || visited.has(key)) return;
  visited.add(key);
  const record = manifest[key];
  if (!record) return;
  if (record.file) files.push(record.file);
  for (const imported of record.imports ?? []) visit(imported);
};

visit(entryKey);

const rows = files.map((file) => {
  const raw = readFileSync(join(DIST, file));
  const gzip = gzipSync(raw, { level: 9 }).length;
  return { file, raw: raw.length, gzip };
});

const totalGzip = rows.reduce((sum, row) => sum + row.gzip, 0);
const totalRaw = rows.reduce((sum, row) => sum + row.raw, 0);
const kb = (bytes) => `${(bytes / 1024).toFixed(2)} kB`;

console.log('Initial (statically imported) JS:');
for (const row of rows) {
  console.log(`  ${row.file.padEnd(46)} ${kb(row.raw).padStart(10)}  gzip ${kb(row.gzip).padStart(9)}`);
}
console.log(`  ${'total'.padEnd(46)} ${kb(totalRaw).padStart(10)}  gzip ${kb(totalGzip).padStart(9)}`);
console.log(`\nBudget: ${BUDGET_KB} kB gzipped`);

if (totalGzip / 1024 > BUDGET_KB) {
  console.error(`Bundle budget exceeded by ${((totalGzip / 1024) - BUDGET_KB).toFixed(2)} kB.`);
  process.exit(1);
}

console.log(`Within budget by ${(BUDGET_KB - totalGzip / 1024).toFixed(2)} kB.`);
