import { CylinderGeometry, Group } from 'three';
import { finish, ground, M } from '../shared/materials';
import { add, bake, rbox } from '../shared/shapes';

/** A slim LED desk lamp: a thin post and a flat glowing bar. */
export function makeLamp() {
  const g = new Group();
  g.position.set(-5.9, 0, -1.2);
  const dark = finish('#2a3654', 'soft');
  add(g, new CylinderGeometry(0.85, 0.9, 0.14, 32), dark, 0, 0.07, 0);
  ground(g, 0, 0, 0, 2.6, 2.6, 0.7);
  add(g, new CylinderGeometry(0.075, 0.075, 5.2, 12), M.brass, 0, 2.7, 0);
  add(g, new CylinderGeometry(0.15, 0.15, 0.32, 16).rotateX(Math.PI / 2), dark, 0, 5.3, 0);
  // the arm and its light point a little towards the desk
  const arm = new Group();
  arm.position.set(0, 5.3, 0);
  arm.rotation.set(0.28, -0.32, -0.05);
  g.add(arm);
  add(arm, rbox(3.5, 0.13, 0.5, 0.06, 3), dark, 1.05, 0.1, 0);
  add(arm, rbox(3.1, 0.07, 0.36, 0.03, 2), finish('#fff0d2', 'lit'), 1.05, 0.015, 0, false, false);
  return { group: bake(g) as Group };
}
