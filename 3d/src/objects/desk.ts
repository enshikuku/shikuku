import { CylinderGeometry, Group, SphereGeometry } from 'three';
import type { Materials } from '../shared/materials';
import { add, merge, rbox } from '../shared/shapes';
import { FLOOR } from './room';

export const DESK = { left: -8.5, right: 8, back: -3, front: 4.2 };

export function makeDesk(m: Materials) {
  const g = new Group();
  const w = DESK.right - DESK.left, d = DESK.front - DESK.back;
  const cx = (DESK.left + DESK.right) / 2, cz = (DESK.back + DESK.front) / 2;
  add(g, rbox(w, 0.42, d, 0.16, 4), m.desk, cx, -0.21, cz);

  const leg = (x: number, z: number) => new CylinderGeometry(0.24, 0.15, -FLOOR - 0.4, 16).translate(x, (FLOOR - 0.4) / 2, z);
  add(g, merge(leg(DESK.right - 0.6, DESK.back + 0.6), leg(DESK.right - 0.6, DESK.front - 0.6)), m.desk);
  add(g, rbox(w - 5.8, 0.7, 0.22, 0.06, 2), m.desk, cx + 2.3, -0.75, DESK.front - 0.7);

  // drawers on the left
  const dx = DESK.left + 2.3, h = -FLOOR - 0.9;
  add(g, rbox(4, h, d - 0.7, 0.12), m.desk, dx, -0.42 - h / 2, cz);
  const fronts = [], knobs = [];
  for (let i = 0; i < 3; i++) {
    const y = -1.4 - i * 2.05;
    fronts.push(rbox(3.6, 1.85, 0.2, 0.09).translate(dx, y, DESK.front - 0.3));
    knobs.push(new SphereGeometry(0.17, 16, 12).translate(dx, y, DESK.front - 0.08));
  }
  add(g, merge(...fronts), m.shelf);
  add(g, merge(...knobs), m.brass);
  return g;
}
