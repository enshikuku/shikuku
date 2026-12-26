/* Copies the built site from 3d/dist to the root of the repository, which
   GitHub Pages serves. It may delete only files that it put there itself:
   they are listed in 3d/built-files.json. */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const here = resolve(import.meta.dirname, '..'), root = resolve(here, '..');
const dist = join(here, 'dist'), list = join(here, 'built-files.json');
// the only places a built file can have
const ours = (f) => /^(index\.html|assets\/[\w.-]+)$/.test(f) && resolve(root, f).startsWith(root + sep);

const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(dist.length + 1).replaceAll('\\', '/')).sort();
const odd = files.filter((f) => !ours(f));
if (odd.length || !files.includes('index.html')) throw new Error(`Unexpected build: ${odd.join(', ') || 'no index.html'}`);

const old = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : [];
const theirs = files.filter((f) => !old.includes(f) && existsSync(join(root, f)) && !readFileSync(join(root, f)).equals(readFileSync(join(dist, f))));
if (theirs.length) throw new Error(`Not made by this script, so not replaced: ${theirs.join(', ')}`);

for (const f of old) if (ours(f) && !files.includes(f)) rmSync(join(root, f), { force: true });
for (const f of files) {
  mkdirSync(dirname(join(root, f)), { recursive: true });
  cpSync(join(dist, f), join(root, f));
}
writeFileSync(list, JSON.stringify(files, null, 2) + '\n');

for (const f of files) {
  const b = readFileSync(join(root, f));
  console.log(f.padEnd(44), `${((/\.(woff2|jpg)$/.test(f) ? b : gzipSync(b)).length / 1024).toFixed(1)} KB`);
}
console.log('The site is in the root folder. Commit and push main to publish it.');
