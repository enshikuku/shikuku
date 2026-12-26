import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const src = readFileSync(new URL('../src/story.ts', import.meta.url), 'utf8').split('/* end of story */')[0];
const lines = [...src.matchAll(/^\s+\w+: (['"])(.*)\1,$/gm)].map((m) => m[2]);
const missing = lines.filter((l) => !page.includes(l));
if (!lines.length || missing.length) {
  console.error('These words are not in the 2D page:', missing);
  process.exit(1);
}
console.log(`words: all ${lines.length} are in the 2D page`);
