// Every word in the 3D version must come from the 2D page.
import { readFileSync } from 'node:fs';
const tidy = (s) => s.replace(/<[^>]*>/g, '').replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&');
const raw = readFileSync(new URL('../../light/index.html', import.meta.url), 'utf8');
const page = raw + tidy(raw);
const src = readFileSync(new URL('../src/story.ts', import.meta.url), 'utf8').split('/* end of story */')[0];
const lines = [...src.matchAll(/^\s+(?:\w+: )?(['"])(.*)\1,$/gm)].map((m) => m[2]);
const missing = lines.filter((l) => !page.includes(l));
if (lines.length < 60 || missing.length) {
  console.error('These words are not in the 2D page:', missing, lines.length);
  process.exit(1);
}
console.log(`words: all ${lines.length} are in the 2D page`);
