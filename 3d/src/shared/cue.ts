/* Small moments that can be heard. The sound code loads later and listens
   here; until then nothing happens. */
export type Cue = 'key' | 'click' | 'beep' | 'type' | 'tick' | 'chime';
let play: (c: Cue) => void = () => {};
let rushing = false;

export const cue = (c: Cue) => { if (!rushing || c === 'click') play(c); };
export const listen = (f: typeof play) => { play = f; };
/** True while the visitor scrolls quickly: then things pass by without a sound. */
export const rush = (v: boolean) => { rushing = v; };

/** A sound for something that begins, once each time it does. */
export function once(c: Cue) {
  let done = false;
  return (now: boolean) => {
    if (!now) done = false;
    else if (!done && !rushing) { done = true; cue(c); }
  };
}
