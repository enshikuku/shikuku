import { Group, Mesh, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { CALM, PHONE } from './device';
import { finish } from './materials';
import { bake, live } from './shapes';

const white = finish('#ffffff', 'gloss'), dark = finish('#16203a', 'gloss'), edge = finish('#141d33', 'matte');
const n = PHONE ? 18 : 28;

/** A pair of blinking eyes with real lids, half sunk into a device's face. */
export function makeEyes(radius: number, gap: number, lidColor: string) {
  const g = live(new Group());
  const lid = finish(lidColor);
  const ball = new SphereGeometry(radius, n, n * 0.7);
  const iris = new SphereGeometry(radius * 1.012, n, 6, 0, Math.PI * 2, 0, 0.56).rotateX(Math.PI / 2);
  const shine = new SphereGeometry(radius * 0.09, 8, 6).translate(-radius * 0.18, radius * 0.22, radius * 0.98);
  const upperGeo = new SphereGeometry(radius * 1.07, n, n / 3, 0, Math.PI * 2, 0, Math.PI / 2);
  const lowerGeo = new SphereGeometry(radius * 1.06, n, n / 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const rim = new TorusGeometry(radius * 1.07, radius * 0.055, 6, n).rotateX(Math.PI / 2);
  const eyes = [-1, 1].map((s) => {
    const e = new Group();
    e.position.x = (s * gap) / 2;
    const look = live(new Group()), upper = live(new Group()), lower = live(new Group());
    look.add(new Mesh(iris, dark), new Mesh(shine, white));
    upper.add(new Mesh(upperGeo, lid), new Mesh(rim, edge));
    lower.add(new Mesh(lowerGeo, lid));
    e.add(new Mesh(ball, white), look, upper, lower);
    g.add(e);
    return { e, look, upper, lower };
  });
  for (const e of eyes) { bake(e.look); bake(e.upper); bake(e.lower); }
  bake(g);
  let open = 0, blink = 0, next = 1 + Math.random() * 3;
  const p = new Vector3();
  return {
    group: g,
    update(dt: number, awake: boolean, target: Vector3) {
      open += ((awake ? 1 : 0) - open) * Math.min(1, dt * 5);
      if (awake && !CALM) {
        next -= dt;
        if (next < 0) { blink = 0.2; next = 2.4 + Math.random() * 2.8; }
      }
      blink = Math.max(0, blink - dt);
      const lids = open * (1 - Math.sin((blink / 0.2) * Math.PI)) * 1.25;
      for (const { e, look, upper, lower } of eyes) {
        upper.rotation.x = -lids * 0.92;
        lower.rotation.x = lids * 0.8;
        e.worldToLocal(p.copy(target));
        const far = Math.hypot(p.x, p.y) || 1;
        const a = Math.min(0.62, Math.atan2(far, Math.max(0.6, Math.abs(p.z) * 0.5)));
        const ease = Math.min(1, dt * 9);
        look.rotation.y += ((p.x / far) * a - look.rotation.y) * ease;
        look.rotation.x += ((-p.y / far) * a - look.rotation.x) * ease;
      }
    },
  };
}
