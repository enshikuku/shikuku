import type { Light, WebGLRenderer } from 'three';

/** Watches the frame time. When it is slow, it lowers the resolution first and
    the shadows after that. It never raises them again, so nothing flickers. */
export class Quality {
  readonly phone = matchMedia('(pointer:coarse)').matches;
  scale = 1;
  private samples: number[] = [];
  private shadowStep = 0;
  private quiet = 2500;

  constructor(private renderer: WebGLRenderer, private shadowLights: () => Light[], private onScale: () => void) {}

  get pixelRatio() {
    return Math.min(devicePixelRatio, this.phone ? 1.75 : 1.5) * this.scale;
  }
  get shadowSize() {
    return this.phone ? 1024 : 2048;
  }
  get label() {
    return `res ${Math.round(this.scale * 100)}% shadows ${['all', 'one', 'off'][this.shadowStep]}`;
  }

  frame(ms: number) {
    if (ms > 250) return; // came back from another tab
    if (this.quiet > 0) return void (this.quiet -= ms);
    this.samples.push(ms);
    if (this.samples.length < 30) return;
    const sorted = this.samples.sort((a, b) => a - b);
    const typical = sorted.slice(0, 27).reduce((a, b) => a + b, 0) / 27; // leaves out single hiccups
    this.samples = [];
    if (typical < (this.phone ? 27 : 18.2)) return;
    if (this.scale > 0.62) {
      this.scale = Math.max(0.6, this.scale * (typical > 28 ? 0.75 : 0.87));
      this.onScale();
    } else if (this.shadowStep < 2) {
      const l = this.shadowLights()[this.shadowStep++];
      if (l) l.castShadow = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.quiet = 350;
  }
}
