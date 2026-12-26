import { Group } from 'three';
import { finish, ground, M, woodMaterials } from '../shared/materials';
import { add, bake, rbox } from '../shared/shapes';
import { FLOOR, WALL } from './room';

export const SHELF = { left: 9, right: 18.4, top: -3.6, back: WALL + 0.25, front: WALL + 3.4 };
/** The low cabinet under the printer. */
export const CABINET = { left: 24.2, right: 30.8, top: -4.6 };

export function makeShelf() {
  const g = new Group(), { shelf } = woodMaterials();
  const w = SHELF.right - SHELF.left, d = SHELF.front - SHELF.back;
  const cx = (SHELF.left + SHELF.right) / 2, cz = (SHELF.back + SHELF.front) / 2;
  const h = SHELF.top - FLOOR;
  const side = (x: number) => add(g, rbox(0.3, h - 0.3, d - 0.2, 0.08, 2), shelf, x, FLOOR + (h - 0.3) / 2, cz);
  add(g, rbox(w, 0.34, d, 0.12, 4), shelf, cx, SHELF.top - 0.17, cz);
  side(SHELF.left + 0.3); side(SHELF.right - 0.3); side(cx + 1.3);
  add(g, rbox(w - 0.7, 0.26, d - 0.3, 0.06, 2), shelf, cx, FLOOR + 0.55, cz);
  add(g, rbox(w - 0.7, h - 0.6, 0.12, 0.04, 1), shelf, cx, FLOOR + h / 2, SHELF.back + 0.1);

  // plain books, no words on them
  const colours = ['#c9584c', '#e9d9b8', '#3a7f74', '#d99a3a', '#41578a', '#b7c3d6', '#8c4a3a'];
  let x = SHELF.left + 0.75;
  const y0 = FLOOR + 0.68;
  for (let i = 0; i < 9; i++) {
    const t = 0.3 + ((i * 37) % 5) * 0.06, bh = 1.9 + ((i * 53) % 7) * 0.09;
    const b = add(g, rbox(t, bh, 1.7, 0.05, 2), finish(colours[i % 7], 'matte'), x + t / 2, y0 + bh / 2, cz + 0.25);
    if (i === 8) { b.rotation.z = 0.2; b.position.x += 0.22; }
    x += t + 0.02;
  }
  add(g, rbox(2.5, 1.7, 2, 0.12), M.cream, SHELF.right - 2, y0 + 0.86, cz + 0.2);
  add(g, rbox(0.9, 0.26, 0.1, 0.05, 2), M.brass, SHELF.right - 2, y0 + 1.1, cz + 1.22);
  ground(g, cx, FLOOR, cz + 0.6, w + 3, d + 3, 0.6);

  // the cabinet
  const kw = CABINET.right - CABINET.left, kx = (CABINET.left + CABINET.right) / 2, kh = CABINET.top - FLOOR;
  add(g, rbox(kw, 0.3, d + 0.3, 0.1, 3), shelf, kx, CABINET.top - 0.15, cz);
  add(g, rbox(kw - 0.3, kh - 0.3, d, 0.08, 2), shelf, kx, FLOOR + (kh - 0.3) / 2, cz);
  for (const s of [-1, 1]) {
    add(g, rbox(kw / 2 - 0.35, kh - 0.75, 0.16, 0.07, 2), M.teal, kx + s * (kw / 4 - 0.05), FLOOR + kh / 2 - 0.12, cz + d / 2 + 0.04);
    add(g, rbox(0.12, 0.7, 0.14, 0.05, 2), M.brass, kx + s * 0.4, FLOOR + kh / 2, cz + d / 2 + 0.18);
  }
  ground(g, kx, FLOOR, cz + 0.6, kw + 3, d + 3, 0.6);
  return bake(g);
}
