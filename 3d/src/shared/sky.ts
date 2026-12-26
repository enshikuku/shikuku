import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { grain, paint } from './textures';

/** A painted backdrop that always fills the view behind a set. */
export function backdrop(stops: [number, string][], w: number, h: number, more?: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const map = paint(256, 512, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    for (const [k, col] of stops) g.addColorStop(k, col);
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    more?.(c, cw, ch);
    grain(c, cw, ch, 5, 9);
  });
  const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, toneMapped: false, fog: false }));
  m.renderOrder = 1;
  return m;
}
