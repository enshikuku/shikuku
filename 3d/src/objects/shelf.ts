import { Group, MeshStandardMaterial } from 'three';
import { ground, type Materials } from '../shared/materials';
import { add, merge, rbox } from '../shared/shapes';
import { FLOOR, WALL } from './room';

export const SHELF = { left: 9, right: 18.4, top: -3.6, back: WALL + 0.25, front: WALL + 3.4 };

export function makeShelf(m: Materials) {
  const g = new Group();
  const w = SHELF.right - SHELF.left, d = SHELF.front - SHELF.back;
  const cx = (SHELF.left + SHELF.right) / 2, cz = (SHELF.back + SHELF.front) / 2;
  const h = SHELF.top - FLOOR;
  const side = (x: number) => rbox(0.3, h - 0.3, d - 0.2, 0.08, 2).translate(x, FLOOR + (h - 0.3) / 2, cz);
  add(g, rbox(w, 0.34, d, 0.12, 4), m.shelf, cx, SHELF.top - 0.17, cz);
  add(g, merge(
    side(SHELF.left + 0.3), side(SHELF.right - 0.3), side(cx + 1.3),
    rbox(w - 0.7, 0.26, d - 0.3, 0.06, 2).translate(cx, FLOOR + 0.55, cz),
    rbox(w - 0.7, h - 0.6, 0.12, 0.04, 1).translate(cx, FLOOR + h / 2, SHELF.back + 0.1),
  ), m.shelf);

  // plain books, no words on them
  const colours = ['#c9584c', '#e9d9b8', '#3a7f74', '#d99a3a', '#41578a', '#b7c3d6', '#8c4a3a'];
  let x = SHELF.left + 0.75;
  const y0 = FLOOR + 0.68;
  for (let i = 0; i < 9; i++) {
    const t = 0.3 + ((i * 37) % 5) * 0.06, bh = 1.9 + ((i * 53) % 7) * 0.09;
    const mat = new MeshStandardMaterial({ color: colours[i % 7], roughness: 0.75 });
    const b = add(g, rbox(t, bh, 1.7, 0.05, 2), mat, x + t / 2, y0 + bh / 2, cz + 0.25);
    if (i === 8) { b.rotation.z = 0.2; b.position.x += 0.22; b.position.y -= 0.0; }
    x += t + 0.02;
  }
  // a storage box on the right
  add(g, rbox(2.5, 1.7, 2, 0.12), m.cream, SHELF.right - 2, y0 + 0.86, cz + 0.2);
  add(g, rbox(0.9, 0.26, 0.1, 0.05, 2), m.brass, SHELF.right - 2, y0 + 1.1, cz + 1.22);
  ground(g, cx, FLOOR, cz + 0.6, w + 3, d + 3, 0.6);
  return g;
}
