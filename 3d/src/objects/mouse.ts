import { CatmullRomCurve3, Group, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { finish, ground, M } from '../shared/materials';
import { add, bake, rbox } from '../shared/shapes';

export function makeMouse() {
  const g = new Group();
  g.position.set(3.45, 0, 2.1);
  g.rotation.y = -0.16;
  add(g, rbox(2, 0.05, 2.1, 0.024, 2), finish('#2f8f8c', 'matte'), 0, 0.026, -0.05);
  ground(g, 0, 0.045, 0.02, 1.15, 1.5, 0.7);
  const shell = new SphereGeometry(0.5, 28, 18);
  shell.scale(0.72, 0.62, 1.05);
  const p = shell.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.12); // flat underneath
  shell.computeVertexNormals();
  add(g, shell, M.white, 0, 0.1, 0);
  add(g, new SphereGeometry(0.075, 12, 10).scale(0.55, 1, 1.4), M.coral, 0, 0.335, -0.22);
  add(g, rbox(0.014, 0.02, 0.4, 0.005, 1), M.rubber, 0, 0.37, -0.21, false).rotation.x = -0.34;
  // the lead runs behind the monitor's foot and up into its back
  g.updateMatrixWorld();
  const world = [[3.5, 0.05, 0.6], [3.3, 0.05, -0.8], [2.4, 0.05, -2], [0.7, 0.05, -2.1], [-0.45, 0.35, -1.8], [-0.6, 1.5, -1.4], [-0.6, 2, -1.05]];
  const lead = new CatmullRomCurve3([
    new Vector3(0, 0.12, -0.48), new Vector3(0.03, 0.08, -0.95), ...world.map(([x, y, z]) => g.worldToLocal(new Vector3(x, y, z))),
  ]);
  add(g, new TubeGeometry(lead, 80, 0.035, 6), M.rubber);
  return { group: bake(g) as Group };
}
