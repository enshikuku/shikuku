import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry } from 'three';
import { CALM } from '../shared/device';
import { finish, ground, M } from '../shared/materials';
import { add, bake, live, merge, rbox } from '../shared/shapes';
import { glow } from '../shared/textures';
import { COLOR } from '../story';

/** Fan blades: one flat turning shape. Also used by the server. */
export function makeBlades(r: number, color: string) {
  const parts = [];
  for (let i = 0; i < 7; i++) parts.push(rbox(r * 0.3, r * 0.72, 0.04, 0.02, 1).translate(r * 0.09, r * 0.52, 0).rotateZ((i * Math.PI * 2) / 7));
  const g = live(new Group());
  add(g, merge(...parts), finish(color, 'matte'), 0, 0, 0, false, false);
  add(g, new CylinderGeometry(r * 0.24, r * 0.24, 0.12, 18).rotateX(Math.PI / 2), M.steel, 0, 0, 0.02, false, false);
  return bake(g);
}

/** A small computer case with a glass side and two slow fans. */
export function makeComputer() {
  const g = new Group();
  const w = 2.7, h = 3.5, d = 1.5, shell = finish('#26324e'), f = d / 2;
  // an open box, so the inside can be seen through the glass
  add(g, rbox(w, 0.16, d, 0.07, 3), shell, 0, h - 0.08 + 0.12, 0);
  add(g, rbox(w, 0.16, d, 0.07, 3), shell, 0, 0.2, 0);
  add(g, rbox(0.16, h, d, 0.07, 3), shell, -w / 2 + 0.08, h / 2 + 0.12, 0);
  add(g, rbox(0.16, h, d, 0.07, 3), shell, w / 2 - 0.08, h / 2 + 0.12, 0);
  add(g, rbox(w - 0.1, h - 0.1, 0.1, 0.04, 1), finish('#101829', 'matte'), 0, h / 2 + 0.12, -f + 0.06, false);
  for (const x of [-1, 1]) add(g, rbox(0.3, 0.13, d - 0.2, 0.05, 1), M.rubber, x * (w / 2 - 0.35), 0.06, 0);
  // inside: a board, a card and its amber edge
  add(g, rbox(1, 2.3, 0.08, 0.03, 1), finish('#1f4a4a', 'matte'), 0.62, 1.95, -f + 0.2, false);
  add(g, rbox(1.05, 0.34, 0.5, 0.05, 2), finish('#39496e'), 0.6, 1.5, -0.1, false);
  add(g, rbox(1.05, 0.05, 0.05, 0.02, 1), finish(COLOR.amber, 'lit'), 0.6, 1.35, 0.17, false, false);
  add(g, rbox(0.5, 0.5, 0.3, 0.06, 2), finish('#8ea3c9', 'metal'), 0.6, 2.45, -0.25, false);
  const fans = [2.62, 1.12].map((y) => {
    const x = -0.52;
    add(g, new RingGeometry(0.58, 0.68, 36), finish('#ffcf8f', 'lit'), x, y, 0.02, false, false);
    const b = makeBlades(0.56, '#5b75aa');
    b.position.set(x, y, -0.04);
    g.add(b);
    return b;
  });
  bake(g);
  const warm = live(new Mesh(new PlaneGeometry(2.6, 3.4), new MeshBasicMaterial({ map: glow('#ff9d4a'), transparent: true, opacity: 0.3, depthWrite: false })));
  warm.position.set(-0.3, h / 2 + 0.1, -f + 0.14);
  const glass = live(new Mesh(new PlaneGeometry(w - 0.3, h - 0.3), new MeshBasicMaterial({ color: '#bcd0f5', transparent: true, opacity: 0.07, depthWrite: false })));
  glass.position.set(0, h / 2 + 0.12, f - 0.03);
  glass.renderOrder = 2;
  g.add(warm, glass);
  ground(g, 0, 0, 0, w + 1.2, d + 1.4, 0.7);
  return { group: g, update(dt: number) { if (!CALM) for (const b of fans) b.rotation.z -= dt * 1.7; } };
}
