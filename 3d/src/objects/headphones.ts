import { CylinderGeometry, Group, TorusGeometry } from 'three';
import { finish, ground, M } from '../shared/materials';
import { add, bake, rbox } from '../shared/shapes';

/** Headphones resting on a small stand. */
export function makeHeadphones() {
  const g = new Group();
  const wood = finish('#a06d3f');
  add(g, new CylinderGeometry(0.62, 0.68, 0.14, 28), wood, 0, 0.07, 0);
  add(g, new CylinderGeometry(0.09, 0.09, 2.1, 12), wood, 0, 1.1, 0);
  add(g, rbox(0.5, 0.16, 0.42, 0.07, 3), wood, 0, 2.14, 0);
  add(g, new TorusGeometry(0.78, 0.095, 10, 32, Math.PI), M.cream, 0, 1.52, 0);
  for (const s of [-1, 1]) {
    add(g, new CylinderGeometry(0.42, 0.42, 0.24, 26).rotateZ(Math.PI / 2), M.coral, s * 0.86, 1.24, 0);
    add(g, new TorusGeometry(0.33, 0.13, 10, 26).rotateY(Math.PI / 2), M.slate, s * 0.68, 1.24, 0);
  }
  ground(g, 0, 0, 0, 2, 2, 0.7);
  return { group: bake(g) as Group };
}
