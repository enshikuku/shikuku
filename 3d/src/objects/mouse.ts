import { CatmullRomCurve3, Group, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { ground, type Materials } from '../shared/materials';
import { add, rbox } from '../shared/shapes';

export function makeMouse(m: Materials) {
  const g = new Group();
  g.position.set(3.45, 0, 2.5);
  g.rotation.y = -0.16;
  add(g, rbox(2, 0.05, 2.1, 0.024, 2), m.teal, 0, 0.026, -0.05);
  ground(g, 0, 0.045, 0.02, 1.15, 1.5, 0.7);
  const shell = new SphereGeometry(0.5, 32, 20);
  shell.scale(0.72, 0.62, 1.05);
  const p = shell.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.12); // flat underneath
  shell.computeVertexNormals();
  add(g, shell, m.white, 0, 0.1, 0);
  const wheel = add(g, new SphereGeometry(0.075, 16, 12).scale(0.55, 1, 1.4), m.coral, 0, 0.335, -0.22);
  add(g, rbox(0.014, 0.02, 0.4, 0.005, 1), m.rubber, 0, 0.37, -0.21, false).rotation.x = -0.34;
  const lead = new CatmullRomCurve3([
    new Vector3(0, 0.12, -0.48), new Vector3(0.05, 0.08, -1), new Vector3(0.35, 0.05, -1.9), new Vector3(-0.1, 0.05, -3.2), new Vector3(-0.7, 0.05, -5.1),
  ]);
  add(g, new TubeGeometry(lead, 48, 0.035, 8), m.rubber);
  return { group: g, wheel };
}
