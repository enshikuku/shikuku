/* Small moments that can be heard. The sound code loads later and listens
   here; until then nothing happens. */
export type Cue = 'key' | 'click' | 'beep' | 'tick' | 'chime';
/** `who` makes the sound, `char` is the letter that was typed. Returns true
    only when the sound was really heard. */
type Play = (c: Cue, who: string, char: string) => boolean;
let play: Play = () => false, quiet: (who: string) => void = () => {}, waking = () => false;
let rushing = false;

export const cue = (c: Cue, who: string, char = '') => (!rushing || c === 'click' || who === 'search') && play(c, who, char);
/** Something left the screen: what it still plays fades out quickly. */
export const hush = (who: string) => quiet(who);
export const listen = (p: Play, q: typeof quiet, w: typeof waking) => { play = p; quiet = q; waking = w; };
/** True while the visitor scrolls very quickly: nothing starts, types or sounds. */
export const rush = (v: boolean) => { rushing = v; };
export const rushed = () => rushing;
/** Nothing types now: the visitor rushes past, or the sound is just coming back. */
export const paused = () => rushing || waking();

/** A sound for something that begins. It counts as played only if it was
    heard, so it waits while the site is still silent. */
export function once(c: Cue, who: string) {
  let done = false;
  return (now: boolean) => {
    if (!now) done = false;
    else if (!done) done = cue(c, who);
  };
}

/** In development: every letter that a display typed, and every sound. */
export type Entry = { at: number; what: string; who: string; char: string; file?: string };
export const journal: Entry[] = [];
export const note = (what: string, who: string, char = '', file?: string) => {
  if (import.meta.env.DEV) journal.push({ at: Math.round(performance.now()), what, who, char, file });
};
