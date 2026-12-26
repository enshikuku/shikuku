import { CALM } from './shared/device';

/** Scroll distance for one second of the trip. */
export const PX = 150;
const IDLE = 5; // seconds without a touch before the trip goes on

/** start: waits for the question. playing: moves by itself. held: follows the
    scrolling. paused: stopped with Space. */
export type State = 'start' | 'playing' | 'held' | 'paused' | 'end';

/** Moves along the timeline: by itself, or with the page's own scrolling, so
    fingers, wheels, keys and the scrollbar all work. */
export class Trip {
  t = 0;
  state: State = 'start';
  private speed = 0;
  private idle = 0;
  private hold = 0;
  private jumping = false;

  constructor(
    private end: number,
    /** Reduced motion: the picture cuts between these moments. */
    private stops: number[],
    private ready: (t: number) => boolean,
    /** Someone is typing or using a device: never move away from them. */
    private busy: () => boolean,
    private cut: (change: () => void) => void,
    private changed: () => void,
    private begin: () => void,
  ) {
    history.scrollRestoration = 'manual';
    const spacer = document.createElement('div');
    spacer.id = 'track';
    spacer.style.height = `calc(100vh + ${end * PX}px)`;
    document.body.append(spacer);
    scrollTo(0, 0);
    for (const e of ['wheel', 'touchmove'] as const) addEventListener(e, () => this.take(), { passive: true });
    for (const e of ['touchstart', 'pointerdown', 'pointermove'] as const) addEventListener(e, () => { this.idle = 0; }, { passive: true });
    addEventListener('scroll', () => {
      if (this.state === 'playing') { if (Math.abs(scrollY - this.t * PX) > 40) this.take(); } // the scrollbar was dragged
      else this.idle = 0;
    }, { passive: true });
    addEventListener('keydown', (e) => {
      this.idle = 0;
      if ((e.target as Element).closest?.('button,input,a')) return;
      if (e.key === ' ') {
        e.preventDefault();
        if (this.state === 'playing') this.go('paused');
        else if (this.state !== 'end') this.begin();
      } else if (e.key === 'Enter' && this.state === 'start') this.begin();
      else if (/^(Arrow|Page|Home|End)/.test(e.key)) this.take();
    });
  }

  private go(state: State) {
    if (state === this.state) return;
    this.state = state;
    this.speed = this.hold = this.idle = 0;
    this.changed();
  }
  private sync() { scrollTo(0, this.t * PX); }
  play() { if (this.state !== 'end') this.go('playing'); }
  /** The visitor takes control. */
  take() {
    this.idle = 0;
    if (this.state === 'playing' || this.state === 'paused') this.go('held');
  }
  /** Cuts straight to a moment, with a short fade. */
  jump(t: number, then?: () => void) {
    t = Math.min(this.end, Math.max(0, t));
    this.jumping = true;
    this.cut(() => { this.t = t; this.sync(); this.jumping = false; this.go(t >= this.end ? 'end' : t <= 0 ? 'start' : 'held'); then?.(); });
  }

  update(dt: number) {
    if (this.jumping) return;
    if (CALM) return this.updateCalm(dt);
    if (this.state === 'playing') {
      this.speed = Math.min(1, this.speed + dt / 0.9);
      const next = Math.min(this.end, this.t + dt * this.speed);
      if (!this.ready(next)) return; // the next set is still on its way
      this.t = next;
      this.sync();
      if (this.t >= this.end) this.go('end');
      return;
    }
    const goal = Math.min(this.end, scrollY / PX);
    this.t += (goal - this.t) * Math.min(1, dt * 7);
    if (Math.abs(goal - this.t) < 0.004) this.t = goal;
    if (this.state === 'paused') return;
    this.settle(goal);
    this.idle = this.busy() ? 0 : this.idle + dt;
    if (this.state === 'held' && this.idle > IDLE) this.go('playing');
  }
  private settle(goal: number) {
    if (goal >= this.end - 0.02) this.go('end');
    else if (goal <= 0.02) this.go('start');
    else if (this.state !== 'held') this.go('held');
  }

  private updateCalm(dt: number) {
    if (this.state === 'playing') { // only after the visitor asked
      this.hold -= dt;
      if (this.hold > 0) return;
      const next = this.stops.find((s) => s > this.t + 0.01);
      if (next === undefined) return this.go('end');
      this.hold = 5;
      this.jumping = true;
      this.cut(() => { this.t = next; this.sync(); this.jumping = false; });
      return;
    }
    if (this.state === 'paused') return;
    const goal = scrollY / PX;
    const near = this.stops.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
    if (near !== this.t) {
      this.jumping = true;
      this.cut(() => { this.t = near; this.jumping = false; });
    }
    this.settle(near);
  }
}
