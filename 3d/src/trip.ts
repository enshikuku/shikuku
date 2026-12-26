import { CALM } from './shared/device';

/** Scroll distance for one second of the journey. */
export const PX = 150;
/** A stop: its words are well framed between `from` and `to`. `at` is the best moment. */
export type Stop = { from: number; to: number; at: number };

/** start: waits for the question. moving: the camera moves by itself, because
    the visitor asked (Search, Space, Page Down) or to settle on a stop.
    held: follows the scrolling. */
export type State = 'start' | 'moving' | 'held' | 'end';

const ease = (k: number) => k * k * (3 - 2 * k);

/** Moves along the timeline with the page's own scrolling, so fingers, wheels,
    keys and the scrollbar all work. The visitor always wins. */
export class Trip {
  t = 0;
  state: State = 'start';
  /** Seconds since the last scroll, touch or movement. */
  still = 0;
  private glide: { a: number; b: number; k: number; long: number } | null = null;
  private jumping = false;
  private mine = 0; // the last scroll position set here
  private seen = 0; // the last scroll position seen
  private since = 9; // seconds since the visitor scrolled
  private origin = 0; // where this scroll began
  private way = 0;
  private settled = true;
  private finger = false;

  constructor(
    readonly end: number,
    private stops: Stop[],
    private ready: (t: number) => boolean,
    private cut: (change: () => void) => void,
    /** The visitor asks the question with a key. */
    private begin: () => void,
  ) {
    history.scrollRestoration = 'manual';
    const spacer = document.createElement('div');
    spacer.id = 'track';
    spacer.style.height = `calc(100vh + ${end * PX}px)`;
    document.body.append(spacer);
    scrollTo(0, 0);
    for (const e of ['wheel', 'touchmove'] as const) addEventListener(e, () => this.stop(), { passive: true });
    const touch = (e: TouchEvent) => { this.finger = e.touches.length > 0; this.still = 0; if (e.type === 'touchstart') this.stop(); };
    for (const e of ['touchstart', 'touchend', 'touchcancel'] as const) addEventListener(e, touch, { passive: true });
    addEventListener('scroll', () => {
      const y = scrollY, own = Math.abs(y - this.mine) < 2;
      if (this.glide) { if (Math.abs(y - this.mine) < 40) return; this.stop(); } // the scrollbar was dragged
      if (own) { this.seen = y; return; }
      if (this.since > 0.4) this.origin = this.t;
      this.way = Math.sign(y - this.seen) || this.way;
      this.seen = y;
      this.mine = -9;
      this.since = this.still = 0;
      this.settled = false;
    }, { passive: true });
    addEventListener('keydown', (e) => {
      const el = e.target as Element;
      if (el.closest?.('input') || e.altKey || e.ctrlKey || e.metaKey) return;
      const space = e.key === ' ';
      if (space && el.closest?.('button,a')) return;
      if (space || e.key === 'PageDown' || e.key === 'PageUp') {
        e.preventDefault();
        this.step(e.key === 'PageUp' || (space && e.shiftKey) ? -1 : 1);
      } else if (e.key === 'Enter' && this.state === 'start' && !el.closest?.('button,a')) this.begin();
      else if (/^(Arrow|Home|End)/.test(e.key)) this.stop();
    });
  }

  private sync() { this.mine = this.seen = Math.round(this.t * PX); scrollTo(0, this.mine); }
  /** Stops any movement of its own. */
  stop() {
    this.still = 0;
    if (!this.glide) return;
    this.glide = null;
    this.origin = this.t;
    this.state = 'held';
  }
  /** Moves the camera to a moment, softly. */
  go(t: number, long: number) {
    this.still = 0;
    if (CALM) return this.jump(t);
    this.settled = true;
    this.glide = { a: this.t, b: t, k: 0, long };
    this.state = 'moving';
  }
  /** The question goes to the first stop, and waits there. */
  ask() { const { at } = this.stops[1]; this.go(at, (at - this.t) * 1.05); }
  /** To the next or the previous stop. */
  private step(way: 1 | -1) {
    if (this.jumping) return;
    if (way > 0 && this.state === 'start') return this.begin();
    const t = this.glide?.b ?? this.t;
    const goal = way > 0 ? this.stops.find((s) => s.from > t + 0.05) : [...this.stops].reverse().find((s) => s.to < t - 0.05);
    if (goal) this.go(goal.at, Math.min(7, Math.max(0.9, Math.abs(goal.at - this.t) / 1.7)));
  }
  /** Cuts straight to a moment, with a short fade. */
  jump(t: number, then?: () => void) {
    t = Math.min(this.end, Math.max(0, t));
    this.glide = null;
    this.jumping = this.settled = true;
    this.still = 0;
    this.cut(() => { this.t = t; this.sync(); this.jumping = false; this.place(t); then?.(); });
  }
  private place(t: number) { this.state = t >= this.end - 0.02 ? 'end' : t <= 0.02 ? 'start' : 'held'; }

  update(dt: number) {
    if (this.jumping) return;
    this.still += dt;
    this.since += dt;
    const g = this.glide;
    if (g) {
      this.still = 0;
      const k = Math.min(1, g.k + dt / g.long), next = g.a + (g.b - g.a) * ease(k);
      if (!this.ready(next)) return; // the next set is still on its way
      g.k = k;
      this.t = next;
      this.sync();
      if (k >= 1) { this.glide = null; this.place(next); }
      return;
    }
    const goal = Math.min(this.end, scrollY / PX);
    if (CALM) {
      const { at } = this.stops.reduce((a, b) => (Math.abs(b.at - goal) < Math.abs(a.at - goal) ? b : a));
      if (at !== this.t) { this.jumping = true; this.cut(() => { this.t = at; this.jumping = false; }); }
      return this.place(at);
    }
    this.t += (goal - this.t) * Math.min(1, dt * 7);
    if (Math.abs(goal - this.t) < 0.004) this.t = goal;
    this.place(goal);
    if (!this.settled && !this.finger && this.since > 0.22 && Math.abs(goal - this.t) < 0.02) { this.settled = true; this.settle(goal); }
  }

  /** The scrolling stopped. If a stop is close, in the direction of the
      scrolling or just behind it, moves onto it. Someone who leaves a stop is
      never pulled back. */
  private settle(t: number) {
    const inside = (s: Stop, x: number) => x >= s.from - 0.01 && x <= s.to + 0.01;
    if (this.stops.some((s) => inside(s, t))) return;
    let to = NaN, best = 9;
    for (const s of this.stops) {
      const edge = t < s.from ? Math.min(s.from + 0.15, s.at) : Math.max(s.to - 0.15, s.at), far = Math.abs(edge - t);
      const ahead = Math.sign(edge - t) === this.way;
      const passed = !inside(s, this.origin) && Math.sign(s.at - this.origin) === this.way;
      if (far < best && (ahead ? far < 1.25 : passed && far < 0.8)) { best = far; to = edge; }
    }
    if (best < 9) this.go(to, 0.5 + best * 0.6);
  }
}
