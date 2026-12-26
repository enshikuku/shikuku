import type { WebGLRenderer } from 'three';
import { PHONE } from './device';

/** Watches the frame time. When it is slow, it lowers the resolution first and
    the shadows after that. On phones it never goes below 1.5 real pixels for
    each CSS pixel, so words stay sharp. It never raises them again, so
    nothing flickers. */
export class Quality {
  private steps = (PHONE ? [1.75, 1.5] : [2, 1.75, 1.5, 1.25, 1]).filter((s, i, a) => s <= devicePixelRatio || i === a.length - 1);
  private step = 0;
  private samples: number[] = [];
  private quiet = 2500;
  shadows = true;

  constructor(private renderer: WebGLRenderer, private changed: () => void) {
    // laptops with a large window start lower: there are already many pixels
    if (!PHONE) while (this.step < this.steps.length - 1 && innerWidth * innerHeight * this.pixelRatio ** 2 > 2.4e6) this.step++;
  }
  get pixelRatio() { return Math.min(devicePixelRatio, this.steps[this.step]); }

  frame(ms: number) {
    if (ms > 250) return; // came back from another tab
    if (this.quiet > 0) return void (this.quiet -= ms);
    this.samples.push(ms);
    if (this.samples.length < 40) return;
    const sorted = this.samples.sort((a, b) => a - b);
    const typical = sorted.slice(0, 36).reduce((a, b) => a + b, 0) / 36; // leaves out single hiccups
    this.samples = [];
    if (typical < (PHONE ? 21.5 : 18.4)) return;
    if (this.step < this.steps.length - 1) {
      this.step++;
      this.changed();
    } else if (this.shadows && typical > 24) {
      this.shadows = false;
      this.renderer.shadowMap.enabled = false;
      this.changed();
    }
    this.quiet = 600;
  }
}
