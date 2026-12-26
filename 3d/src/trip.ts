/** Scroll distance for one second of the trip. */
const PX = 170;

export type State = 'start' | 'playing' | 'paused' | 'end';

/** Moves along the timeline: by itself after Search, or with the scrollbar.
    The page really scrolls, so touch, keys and the scrollbar all work. */
export class Trip {
  t = 0;
  state: State = 'start';
  private speed = 0;
  private hold = 0;
  private jumping = false;

  constructor(
    private end: number,
    private calm: boolean,
    /** Reduced motion: the camera cuts between these moments instead of flying. */
    private stops: number[],
    private ready: (t: number) => boolean,
    private cut: (change: () => void) => void,
    private changed: () => void,
  ) {
    history.scrollRestoration = 'manual';
    const spacer = document.createElement('div');
    spacer.style.height = `calc(100vh + ${end * PX}px)`;
    document.body.append(spacer);
    scrollTo(0, 0);
    for (const e of ['wheel', 'touchmove'] as const) addEventListener(e, () => this.pause(), { passive: true });
    addEventListener('scroll', () => {
      // the scrollbar was dragged during the trip
      if (this.state === 'playing' && Math.abs(scrollY - this.t * PX) > 40) this.pause();
    }, { passive: true });
    addEventListener('keydown', (e) => {
      if (/^(Arrow|Page|Home|End| )/.test(e.key) && !(e.target as Element).closest?.('button,input')) this.pause();
    });
  }

  private go(state: State) {
    if (state === this.state) return;
    this.state = state;
    this.speed = this.hold = 0;
    this.changed();
  }
  private sync() {
    scrollTo(0, this.t * PX);
  }
  play() { this.go('playing'); }
  pause() { if (this.state === 'playing') this.go('paused'); }
  /** Cuts straight to a moment, with a short fade. */
  jump(t: number) {
    t = Math.min(this.end, Math.max(0, t));
    this.jumping = true;
    this.go(t >= this.end ? 'end' : t <= 0 ? 'start' : 'paused');
    this.cut(() => { this.t = t; this.sync(); this.jumping = false; });
  }

  update(dt: number) {
    if (this.jumping) return;
    if (this.calm) return this.updateCalm(dt);
    if (this.state === 'playing') {
      this.speed = Math.min(1, this.speed + dt / 0.9);
      if (!this.ready(this.t)) return;
      this.t = Math.min(this.end, this.t + dt * this.speed);
      this.sync();
      if (this.t >= this.end) this.go('end');
      return;
    }
    const goal = Math.min(this.end, scrollY / PX);
    this.t += (goal - this.t) * Math.min(1, dt * 6);
    if (Math.abs(goal - this.t) < 0.002) this.t = goal;
    this.settle(goal);
  }
  private settle(goal: number) {
    if (goal >= this.end - 0.02) this.go('end');
    else if (goal <= 0.02) this.go('start');
    else this.go('paused');
  }

  private updateCalm(dt: number) {
    if (this.state === 'playing') {
      this.hold -= dt;
      if (this.hold > 0) return;
      const next = this.stops.find((s) => s > this.t + 0.01);
      if (next === undefined) return this.go('end');
      this.hold = 3.4;
      this.jumping = true;
      this.cut(() => { this.t = next; this.sync(); this.jumping = false; });
      return;
    }
    const goal = scrollY / PX;
    const near = this.stops.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
    if (near !== this.t) {
      this.jumping = true;
      this.cut(() => { this.t = near; this.jumping = false; });
    }
    this.settle(near);
  }
}
