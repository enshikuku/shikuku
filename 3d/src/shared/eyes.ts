import { Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type Material } from 'three';

/** A pair of blinking eyes with real lids, half sunk into a device's face. */
export function makeEyes(radius: number, gap: number, lid: Material, calm: boolean) {
  const g = new Group();
  const white = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.22 });
  const dark = new MeshStandardMaterial({ color: '#16203a', roughness: 0.16 });
  const ball = new SphereGeometry(radius, 28, 20);
  const iris = new SphereGeometry(radius * 1.012, 24, 8, 0, Math.PI * 2, 0, 0.56).rotateX(Math.PI / 2);
  const shine = new SphereGeometry(radius * 0.09, 10, 8).translate(-radius * 0.18, radius * 0.22, radius * 0.98);
  const upperGeo = new SphereGeometry(radius * 1.07, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const lowerGeo = new SphereGeometry(radius * 1.06, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const rim = new TorusGeometry(radius * 1.07, radius * 0.055, 8, 36).rotateX(Math.PI / 2);
  const edge = new MeshStandardMaterial({ color: '#141d33', roughness: 0.6 });
  const eyes = [-1, 1].map((s) => {
    const e = new Group();
    e.position.x = (s * gap) / 2;
    const look = new Group();
    look.add(new Mesh(iris, dark), new Mesh(shine, white));
    const upper = new Mesh(upperGeo, lid), lower = new Mesh(lowerGeo, lid);
    upper.add(new Mesh(rim, edge));
    e.add(new Mesh(ball, white), look, upper, lower);
    g.add(e);
    return { e, look, upper, lower };
  });
  let open = 0, blink = 0, next = 2.5;
  const p = new Vector3();
  return {
    group: g,
    update(dt: number, awake: boolean, target: Vector3) {
      open += ((awake ? 1 : 0) - open) * Math.min(1, dt * 5);
      if (awake && !calm) {
        next -= dt;
        if (next < 0) { blink = 0.2; next = 2.4 + Math.random() * 2.8; }
      }
      blink = Math.max(0, blink - dt);
      const lids = open * (1 - Math.sin((blink / 0.2) * Math.PI)) * 1.25;
      for (const { e, look, upper, lower } of eyes) {
        upper.rotation.x = -lids * 0.92;
        lower.rotation.x = lids * 0.8;
        e.worldToLocal(p.copy(target));
        const flat = Math.hypot(p.x, p.y) || 1;
        const a = Math.min(0.62, Math.atan2(flat, Math.max(0.6, Math.abs(p.z) * 0.5)));
        const ease = Math.min(1, dt * 9);
        look.rotation.y += ((p.x / flat) * a - look.rotation.y) * ease;
        look.rotation.x += ((-p.y / flat) * a - look.rotation.x) * ease;
      }
    },
  };
}
