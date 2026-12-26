import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { COLOR } from '../story';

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

function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, alpha: number, seed: number) {
  const r = random(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(90,60,20,${alpha})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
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

/** The cream striped wallpaper of the 2D page: 74 parts cream, 16 parts stripe. */
export const wallpaper = (repeat: [number, number]) =>
  paint(512, 512, (c, w, h) => {
    c.fillStyle = COLOR.cream;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      c.fillStyle = '#ebd2a6';
      c.fillRect((i + 74 / 90) * (w / 2), 0, (16 / 90) * (w / 2), h);
      c.fillStyle = 'rgba(150,105,50,.16)';
      c.fillRect((i + 74 / 90) * (w / 2), 0, 1.5, h);
      c.fillRect((i + 1) * (w / 2) - 1.5, 0, 1.5, h);
    }
    speckle(c, w, h, 9000, 0.045, 4);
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

/** How the lamp's warm light fades over the walls. */
export const lampGlow = () => {
  const t = paint(256, 256, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 256, 256);
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 16; i++) {
      const d = (i / 16) * 22, k = 1 / (1 + (d / 6.5) ** 2) * (1 - (i / 16) ** 3);
      g.addColorStop(i / 16, `rgb(${255 * k ** 0.4545},${212 * k ** 0.4545},${160 * k ** 0.4545})`);
    }
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  t.channel = 1;
  return t;
};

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
