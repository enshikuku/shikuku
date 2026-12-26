/* Every sound of the site, made here with Web Audio. It is loaded after the
   first screen, and stays silent until the visitor's first tap or key. */
import { listen, type Cue } from './shared/cue';

const LOUD = 0.55;
/** How soon the same sound may come again, in seconds. */
const GAP: Record<Cue, number> = { key: 0.04, click: 0.09, beep: 2.5, type: 0.085, tick: 1.5, chime: 6 };

export function makeSound(wanted: boolean) {
  let on = wanted, power = true, ctx: AudioContext | null = null;
  let master!: GainNode, hiss!: AudioBuffer, rumble!: AudioBuffer;
  let beds: Record<'sea' | 'hum' | 'whirr', GainNode>;
  const last: Partial<Record<Cue, number>> = {}, level = { sea: 0, hum: 0, whirr: 0 };
  let playing = 0;

  const gain = (v: number, to: AudioNode | AudioParam) => { const g = ctx!.createGain(); g.gain.value = v; g.connect(to as AudioNode); return g; };
  const filter = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => {
    const b = ctx!.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    b.connect(to);
    return b;
  };
  const tone = (f: number, to: AudioNode, type: OscillatorType = 'sine') => {
    const o = ctx!.createOscillator();
    o.type = type; o.frequency.value = f;
    o.connect(to);
    return o;
  };
  const loop = (b: AudioBuffer, to: AudioNode) => {
    const s = ctx!.createBufferSource();
    s.buffer = b; s.loop = true; s.loopEnd = 3.75;
    s.connect(to);
    s.start();
  };

  function build() {
    ctx = new AudioContext();
    const soft = ctx.createDynamicsCompressor(); // nothing can ever jump out
    soft.threshold.value = -20;
    soft.connect(ctx.destination);
    master = gain(0, soft);
    const rate = ctx.sampleRate, n = rate * 4;
    hiss = ctx.createBuffer(1, n, rate);
    rumble = ctx.createBuffer(1, n, rate);
    const h = hiss.getChannelData(0), r = rumble.getChannelData(0);
    let low = 0;
    for (let i = 0; i < n; i++) { h[i] = Math.random() * 2 - 1; low = (low + h[i] * 0.02) / 1.02; r[i] = low * 3.5; }
    for (let i = 0, m = rate / 4; i < m; i++) { const k = i / m; r[n - m + i] = r[n - m + i] * (1 - k) + r[i] * k; } // the loop has no seam
    r.copyWithin(0, Math.floor(rate / 4));

    beds = { sea: gain(0, master), hum: gain(0, master), whirr: gain(0, master) };
    // the sea: muffled water that slowly comes and goes
    const swell = gain(0.75, beds.sea), deep = filter('lowpass', 340, 0.4, swell);
    loop(rumble, deep);
    const slow = gain(0.25, swell.gain);
    tone(0.12, slow).start();
    // machines: a low hum with some air in it
    for (const [f, v] of [[60, 0.5], [120, 0.22], [181, 0.06]]) tone(f, gain(v, beds.hum)).start();
    loop(rumble, filter('bandpass', 300, 0.5, gain(0.9, beds.hum)));
    // the printer: a small motor that pulls paper
    const pull = gain(0.6, beds.whirr);
    tone(9, gain(0.3, pull.gain)).start();
    loop(hiss, filter('bandpass', 850, 1.6, gain(0.35, pull)));
    tone(92, filter('lowpass', 380, 0.5, gain(0.3, pull)), 'triangle').start();
  }

  const want = () => on && power && !document.hidden;
  function apply() {
    if (!ctx) return;
    const now = ctx.currentTime, go = want();
    if (go) ctx.resume().catch(() => {});
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(go ? LOUD : 0, now, go ? 0.15 : 0.04);
    if (!go) setTimeout(() => { if (!want()) ctx!.suspend().catch(() => {}); }, 260);
  }

  /** The browser allows sound only after a tap, click or key press. */
  function wake() {
    if (!on || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    if (!ctx) { build(); apply(); }
    else if (ctx.state !== 'running' && want()) apply();
  }
  for (const e of ['click', 'keydown', 'pointerup', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', apply);
  if (navigator.userActivation?.hasBeenActive) wake(); // it was touched while this was loading

  /** One short sound: a soft start, then it fades. */
  function note(f: number, at: number, loud: number, long: number, type: OscillatorType = 'sine', to = f) {
    const t = ctx!.currentTime + at, g = gain(0, master), o = tone(f, g, type);
    o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + Math.min(0.012, long / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.start(t);
    o.stop(t + long + 0.02);
    playing++;
    o.onended = () => { playing--; g.disconnect(); };
  }
  function tap(f: number, loud: number, long: number) {
    const t = ctx!.currentTime, g = gain(0, master), s = ctx!.createBufferSource();
    s.buffer = hiss;
    s.connect(filter('bandpass', f, 0.9, g));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.start(t, Math.random() * 3, long + 0.02);
    playing++;
    s.onended = () => { playing--; g.disconnect(); };
  }
  const some = (v: number) => v * (0.88 + Math.random() * 0.24);
  const sounds: Record<Cue, () => void> = {
    key() { tap(some(1500), 0.13, 0.045); note(some(190), 0, 0.035, 0.05); },
    click() { note(430, 0, 0.09, 0.07, 'sine', 250); tap(1200, 0.05, 0.03); },
    beep() { note(587, 0, 0.055, 0.14); note(784, 0.13, 0.055, 0.2); },
    type() { tap(some(1250), 0.05, 0.035); },
    tick() { note(1046, 0, 0.05, 0.09); },
    chime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { note(f, i * 0.12, 0.065, 1.7); note(f / 2, i * 0.12, 0.025, 1.3, 'triangle'); }); },
  };
  listen((c) => {
    if (!ctx || !want() || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (last[c] ?? -9) < GAP[c] || (playing > 10 && c !== 'chime')) return;
    last[c] = now;
    sounds[c]();
  });

  return {
    get on() { return on; },
    set(v: boolean) { on = v; if (v) wake(); apply(); },
    setPower(v: boolean) { if (v !== power) { power = v; apply(); } },
    /** Background sounds, from 0 to 1. Each fades on its own. */
    beds(sea: number, hum: number, whirr: number) {
      const goal = { sea: sea * 0.34, hum: hum * 0.1, whirr: whirr * 0.075 };
      for (const k of ['sea', 'hum', 'whirr'] as const) {
        if (Math.abs(goal[k] - level[k]) < 0.004 && (goal[k] || !level[k])) continue;
        if (!ctx) continue;
        const up = goal[k] > level[k];
        level[k] = goal[k];
        beds[k].gain.setTargetAtTime(goal[k], ctx.currentTime, k === 'whirr' ? 0.07 : up ? 0.7 : 0.3);
      }
    },
  };
}
export type Sound = ReturnType<typeof makeSound>;
