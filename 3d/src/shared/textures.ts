import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Small seeded random, so the room looks the same on every visit. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

/** `live` pictures are redrawn often, so they stay in normal memory, where
    sending them to the graphics chip is quick. */
export function paint(w: number, h: number, draw: Draw, repeat?: [number, number], live = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d', { willReadFrequently: live })!, w, h);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** Wood grain running along x. `planks` splits it into boards. */
export const wood = (base: string, dark: string, seed: number, planks = 1, repeat: [number, number] = [1, 1]) =>
  paint(1024, 512, (c, w, h) => {
    const r = random(seed);
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      c.save();
      c.beginPath();
      c.rect(0, y0, w, ph);
      c.clip();
      c.fillStyle = base;
      c.fillRect(0, y0, w, ph);
      c.globalAlpha = r() * 0.22;
      c.fillStyle = dark;
      c.fillRect(0, y0, w, ph);
      const lines = Math.round(ph / 4.5);
      const a = 3 + r() * 5, k = r() * 6;
      for (let i = 0; i < lines; i++) {
        const y = y0 + (i + r()) * (ph / lines);
        c.globalAlpha = 0.05 + r() * 0.17;
        c.strokeStyle = r() > 0.25 ? dark : '#ffe2b0';
        c.lineWidth = 0.6 + r() * 2.4;
        c.beginPath();
        for (let x = 0; x <= w; x += 32) {
          // whole cycles across the width, so the texture tiles
          const f = (x / w) * Math.PI * 2;
          const yy = y + Math.sin(f + k) * a + Math.sin(f * 3 + k + i * 0.05) * a * 0.35;
          x ? c.lineTo(x, yy) : c.moveTo(x, yy);
        }
        c.stroke();
      }
      if (planks > 1) {
        c.globalAlpha = 0.55;
        c.fillStyle = '#3c2411';
        c.fillRect(0, y0, w, 2.5);
        c.fillRect(((p * 0.37) % 1) * w, y0, 3, ph);
      }
      c.restore();
    }
  }, repeat);

/** A soft dark smudge that grounds an object on a surface. */
export const smudge = () =>
  paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(24,12,4,.85)');
    g.addColorStop(0.5, 'rgba(24,12,4,.5)');
    g.addColorStop(1, 'rgba(24,12,4,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

export const glow = (color: string) =>
  paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, color);
    g.addColorStop(0.25, color + '88');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

/** A soft pool of light painted on a picture. */
export function pool(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, strength: number, mix = false) {
  c.save();
  if (!mix) c.globalCompositeOperation = 'lighter'; // mix: warm light on blue stays warm
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (let i = 0; i <= 10; i++) {
    const d = i / 10, k = strength * (1 - d) ** 2 * (1 + 2 * d);
    g.addColorStop(d, `rgba(${color},${k.toFixed(4)})`);
  }
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}
/** Fine grain, which also hides steps in dark gradients. */
export function grain(c: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number) {
  const d = c.getImageData(0, 0, w, h), r = random(seed);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (r() - 0.5) * amount;
    d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
  }
  c.putImageData(d, 0, 0);
}

export const dusk = () =>
  paint(64, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#24365e');
    g.addColorStop(0.55, '#5a6f9e');
    g.addColorStop(0.82, '#d99a7c');
    g.addColorStop(1, '#e9b98a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
