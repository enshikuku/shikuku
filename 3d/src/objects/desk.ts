import { CylinderGeometry, Group, SphereGeometry } from 'three';
import { finish, M, woodMaterials } from '../shared/materials';
import { add, bake, merge, rbox } from '../shared/shapes';
import { FLOOR } from './room';

export const DESK = { left: -8.5, right: 8, back: -3, front: 5 };

export function makeDesk() {
  const g = new Group(), { desk, shelf } = woodMaterials();
  const w = DESK.right - DESK.left, d = DESK.front - DESK.back;
  const cx = (DESK.left + DESK.right) / 2, cz = (DESK.back + DESK.front) / 2;
  add(g, rbox(w, 0.42, d, 0.16, 4), desk, cx, -0.21, cz);
  // the light strip along the back edge
  add(g, rbox(w - 1.4, 0.09, 0.09, 0.04, 1), finish('#ffc98a', 'lit'), cx, -0.12, DESK.back - 0.06, false, false);

  const leg = (x: number, z: number) => new CylinderGeometry(0.24, 0.15, -FLOOR - 0.4, 14).translate(x, (FLOOR - 0.4) / 2, z);
  add(g, merge(leg(DESK.right - 0.6, DESK.back + 0.6), leg(DESK.right - 0.6, DESK.front - 0.6)), desk);
  add(g, rbox(w - 5.8, 0.7, 0.22, 0.06, 2), desk, cx + 2.3, -0.75, DESK.front - 0.7);

  // drawers on the left
  const dx = DESK.left + 2.3, h = -FLOOR - 0.9;
  add(g, rbox(4, h, d - 0.7, 0.12), desk, dx, -0.42 - h / 2, cz);
  for (let i = 0; i < 3; i++) {
    const y = -1.4 - i * 2.05;
    add(g, rbox(3.6, 1.85, 0.2, 0.09), shelf, dx, y, DESK.front - 0.3);
    add(g, new SphereGeometry(0.17, 14, 10), M.brass, dx, y, DESK.front - 0.08);
  }
  return bake(g);
}
