import { CatmullRomCurve3, Group, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { ground, matte, type Materials } from '../shared/materials';
import { add, rbox } from '../shared/shapes';

export function makeMouse(m: Materials) {
  const g = new Group();
  g.position.set(3.45, 0, 2.5);
  g.rotation.y = -0.16;
  add(g, rbox(2, 0.05, 2.1, 0.024, 2), matte('#2f8f8c'), 0, 0.026, -0.05);
  ground(g, 0, 0.045, 0.02, 1.15, 1.5, 0.7);
  const shell = new SphereGeometry(0.5, 32, 20);
  shell.scale(0.72, 0.62, 1.05);
  const p = shell.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.12); // flat underneath
  shell.computeVertexNormals();
  add(g, shell, m.white, 0, 0.1, 0);
  const wheel = add(g, new SphereGeometry(0.075, 16, 12).scale(0.55, 1, 1.4), m.coral, 0, 0.335, -0.22);
  add(g, rbox(0.014, 0.02, 0.4, 0.005, 1), m.rubber, 0, 0.37, -0.21, false).rotation.x = -0.34;
  // the lead runs behind the monitor's foot and up into its back
  g.updateMatrixWorld();
  const world = [[3.55, 0.05, 1.1], [3.5, 0.05, -0.6], [2.5, 0.05, -2], [0.7, 0.05, -2.2], [-0.45, 0.35, -1.95], [-0.6, 1.5, -1.65], [-0.6, 2, -1.35]];
  const lead = new CatmullRomCurve3([
    new Vector3(0, 0.12, -0.48), new Vector3(0.03, 0.08, -0.95), ...world.map(([x, y, z]) => g.worldToLocal(new Vector3(x, y, z))),
  ]);
  add(g, new TubeGeometry(lead, 120, 0.035, 8), m.rubber);
  return { group: g, wheel };
}
