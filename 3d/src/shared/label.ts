import { Mesh, MeshBasicMaterial, PlaneGeometry, type BufferGeometry, type CanvasTexture } from 'three';
import { PHONE } from './device';
import { paint } from './textures';

export const BRIC = 'Bric,"Trebuchet MS",sans-serif';
export const CODE = 'Consolas,Menlo,"DejaVu Sans Mono",monospace';
const DENSE = PHONE ? 150 : 200; // picture pixels for one unit

export type Label = {
  lines: string[]; w: number; h: number; size: number;
  color?: string; back?: string; font?: string; weight?: number; round?: number; border?: [string, number];
  align?: 'left' | 'center'; pad?: number; row?: number; dense?: number;
};

/** Words on a flat surface. They are not lit, so they stay crisp and clean. */
export function label(o: Label, geo?: BufferGeometry) {
  let ctx!: CanvasRenderingContext2D;
  const k = o.dense ?? DENSE;
  const map: CanvasTexture = paint(Math.round(o.w * k), Math.round(o.h * k), (c) => { ctx = c; c.scale(k, k); });
  const draw = (lines = o.lines, color = o.color ?? '#1d2b45', back = o.back) => {
    const c = ctx, { w, h, size } = o;
    c.clearRect(0, 0, w, h);
    if (back) {
      const b = o.border?.[1] ?? 0;
      c.fillStyle = back;
      c.beginPath();
      c.roundRect(b / 2, b / 2, w - b, h - b, o.round ?? 0);
      c.fill();
      if (o.border) { c.strokeStyle = o.border[0]; c.lineWidth = b; c.stroke(); }
    }
    c.fillStyle = color;
    c.font = `${o.weight ?? 700} ${size}px ${o.font ?? BRIC}`;
    c.textAlign = o.align ?? 'center';
    c.textBaseline = 'alphabetic';
    const row = o.row ?? size * 1.22;
    lines.forEach((l, i) => c.fillText(l, o.align === 'left' ? o.pad ?? 0 : w / 2, h / 2 + (i - (lines.length - 1) / 2) * row + size * 0.34));
    map.needsUpdate = true;
  };
  draw();
  const mesh = new Mesh(geo ?? new PlaneGeometry(o.w, o.h), new MeshBasicMaterial({ map, transparent: !o.back || !!o.round, depthWrite: !!o.back, toneMapped: false }));
  return { mesh, draw, ctx, map };
}
