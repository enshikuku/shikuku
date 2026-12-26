import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group,
  HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, Scene, SphereGeometry, TorusGeometry, type Texture,
} from 'three';
import type { Part } from '../part';
import { makeCable, makeLine } from '../shared/cable';
import { CameraPath, smooth, type Shot } from '../shared/camera';
import { CALM, PHONE } from '../shared/device';
import { label } from '../shared/label';
import { finish, M } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { backdrop } from '../shared/sky';
import { glow, grain, paint, pool, random } from '../shared/textures';
import { COLOR, rows, STORY } from '../story';

const X = [0, 12.5, 25], Y = [0.4, -0.2, 0.3], W = 5.3, SAND = -4.2;
const T = [2.4, 6.2, 10]; // the signal reaches each joint
const HOLD = 2.3;
export const SEA_END = 14.6;

const SHOTS: Shot[] = [
  { t: 0, look: [-4.6, 1.8, 0], dir: [0.12, 0.05, 1], w: 7.5, h: 6.4, tall: { w: 5.8 } },
  ...X.flatMap((x, i): Shot[] => [
    { t: T[i], look: [x, Y[i] + (i ? 0.1 : 0.7), 0], dir: [-0.06, 0.07, 1], w: 7.4, h: 6, tall: { w: 6.1 } },
    { t: T[i] + HOLD, look: [x + 0.15, Y[i] + (i ? 0.1 : 0.7), 0], dir: [0.04, 0.06, 1], w: 7.2, h: 5.9, tall: { w: 6 } },
  ]),
  { t: SEA_END, look: [36.4, -1.6, -2.4], dir: [-0.12, 0.06, 1], w: 1.7, h: 1.7 },
];

function makeFish(color: string, k: number) {
  const f = live(new Group()), body = finish(color);
  add(f, new SphereGeometry(0.5, 20, 14).scale(1.25, 0.82, 0.5), body, 0, 0, 0, false, false);
  add(f, new ConeGeometry(0.42, 0.6, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.22), body, -0.78, 0, 0, false, false);
  add(f, new ConeGeometry(0.26, 0.5, 4).rotateZ(0.5).scale(1, 1, 0.2), body, -0.05, 0.42, 0, false, false);
  for (const s of [-1, 1]) {
    add(f, new SphereGeometry(0.12, 12, 8), finish('#ffffff', 'gloss'), 0.36, 0.1, s * 0.17, false, false);
    add(f, new SphereGeometry(0.065, 10, 8), finish('#111a30', 'gloss'), 0.41, 0.11, s * 0.25, false, false);
  }
  f.scale.setScalar(k);
  return bake(f) as Group;
}

/** On the seabed: one cable, and a few words on each of its joints. */
export function makeSea(env: Texture | null): Part {
  const scene = new Scene(), g = new Group();
  scene.background = new Color('#11587f');
  scene.fog = new Fog('#155f88', PHONE ? 20 : 15, 44);
  scene.environment = env;
  scene.environmentIntensity = 0.35;
  const deep = backdrop([[0, '#4fb9d3'], [0.4, '#23809f'], [0.75, '#135b80'], [1, '#0f4a6d']], 120, 34, (c, w) => pool(c, w * 0.4, 0, 120, 200, '190,245,255', 0.25));
  deep.position.set(14, 6, -22);
  scene.add(deep);

  // rippled sand with stones, weed and coral
  const sand = new PlaneGeometry(90, 34, PHONE ? 80 : 130, 24).rotateX(-Math.PI / 2), p = sand.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 0.5) * 0.22 + Math.sin(x * 0.23 + z * 0.4) * 0.3 + Math.sin(x * 1.7 + z * 1.1) * 0.05); }
  sand.computeVertexNormals();
  add(g, sand, finish('#c9b483', 'matte', paint(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); grain(c, w, h, 34, 3); }, [40, 16])), 16, SAND, -9, false);
  const r = random(12);
  const coral = ['#f4695c', '#e98a7a', '#ffb02e', '#8fb4ea'];
  for (let i = 0; i < 26; i++) {
    const x = -10 + i * 1.9 + r(), z = -2.6 - r() * 7, y = SAND + 0.1, k = 0.4 + r() * 0.6;
    if (i % 3 === 0) add(g, new SphereGeometry(k, 14, 10).scale(1.3, 0.7, 1), finish(['#6f86a0', '#59708c'][i % 2], 'matte'), x, y + 0.1, z);
    else if (i % 3 === 1) for (let b = 0; b < 5; b++) {
      const h = (0.9 + r()) * (0.6 + k), a = r() * 6.3;
      add(g, new CapsuleGeometry(0.11, h, 4, 8), finish(coral[i % 4], 'matte'), x + Math.cos(a) * 0.35, y + h / 2, z + Math.sin(a) * 0.3).rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.4);
    } else for (let b = 0; b < 4; b++) {
      const h = 1.2 + r() * 1.7;
      add(g, new ConeGeometry(0.14, h, 5).scale(1, 1, 0.4), finish(['#2f9a78', '#3fb58c'][b % 2], 'matte'), x + b * 0.24 - 0.4, y + h / 2, z).rotation.z = (r() - 0.5) * 0.4;
    }
  }

  // the joints that carry the words
  const lamps = X.map((x, i) => {
    const j = new Group();
    j.position.set(x, Y[i], 0);
    j.rotation.z = [0.02, -0.018, 0.015][i];
    add(j, rbox(W, 1.85, 1.5, 0.42, 5), finish('#f2f6fb'));
    for (const s of [-1, 1]) {
      add(j, rbox(0.2, 1.91, 1.56, 0.09, 3), M.amber, s * (W / 2 - 0.4), 0, 0);
      add(j, new CylinderGeometry(0.3, 0.62, 0.75, 20).rotateZ(-s * Math.PI / 2), M.slate, s * (W / 2 + 0.3), 0, 0);
      add(j, new CylinderGeometry(0.09, 0.09, 9, 8), finish('#4c5f80', 'matte'), s * 1.4, -4.6, -0.2, false);
    }
    g.add(j);
    const lines = rows(STORY.seaLines[i], 19);
    const dark = label({ lines, w: 4.36, h: 1.6, size: 0.43, row: 0.6, back: '#f2f6fb', color: '#c3cddb' });
    const lit = label({ lines, w: 4.36, h: 1.6, size: 0.43, row: 0.6, back: '#fffdf4' });
    for (const [n, l] of [dark, lit].entries()) { l.mesh.position.set(0, 0, 0.757 + n * 0.006); j.add(live(l.mesh)); }
    (lit.mesh.material as MeshBasicMaterial).transparent = true;
    for (const m of [dark, lit]) (m.mesh.material as MeshBasicMaterial).fog = false;
    return { mat: lit.mesh.material as MeshBasicMaterial, k: 0 };
  });
  const name = label({ lines: rows(STORY.sea, 14), w: 4.6, h: 1.5, size: 0.56, row: 0.68, color: '#eafaff' });
  name.mesh.position.set(X[0], 3, -0.4);
  (name.mesh.material as MeshBasicMaterial).fog = false;
  name.mesh.renderOrder = 4;
  g.add(live(name.mesh));

  // the way out: a pipe in the rock
  const rock = new Group();
  rock.position.set(36.4, -1.6, -2.6);
  add(rock, new SphereGeometry(4.4, 18, 12).scale(1.15, 1.15, 0.7), finish('#46607c', 'matte'), 0.3, -0.6, -2.9);
  add(rock, new SphereGeometry(2.4, 14, 10), finish('#57718d', 'matte'), -3.2, -2.2, -1.6);
  add(rock, new SphereGeometry(2, 14, 10), finish('#516a86', 'matte'), 3.5, -2.3, -1.2);
  add(rock, new CylinderGeometry(1.5, 1.5, 1.6, 32, 1, true).rotateX(Math.PI / 2), finish('#26344f'), 0, 0, 0.1);
  add(rock, new TorusGeometry(1.5, 0.2, 12, 40), M.amber, 0, 0, 0.9);
  add(rock, new CylinderGeometry(1.49, 1.49, 0.05, 32).rotateX(Math.PI / 2), finish('#0a1222', 'lit'), 0, 0, 0.55, false, false);
  g.add(rock);
  bake(g);
  scene.add(g);

  const sag = (a: number, b: number, i: number): [number, number, number][] => {
    const w = b - a, y0 = Y[i], y1 = Y[i + 1];
    return [[a + W / 2 + 0.6, y0, 0], [a + W / 2 + 1.2, y0 - 0.2, 0], [a + w / 2, -1.5, 0.15], [b - W / 2 - 1.2, y1 - 0.2, 0], [b - W / 2 - 0.6, y1, 0]];
  };
  const runs = [
    makeCable([[-13, 6.5, -1], [-9.6, 3.2, -0.5], [-6.4, 1.2, 0], [-4, Y[0] + 0.1, 0], [X[0] - W / 2 - 0.6, Y[0], 0]], 90, 0.17),
    makeCable(sag(X[0], X[1], 0), 90, 0.17), makeCable(sag(X[1], X[2], 1), 90, 0.17),
    makeCable([[X[2] + W / 2 + 0.6, Y[2], 0], [X[2] + 4.4, -0.3, 0.1], [X[2] + 7, -1.9, 0.6], [34.4, -2.5, 0.6], [36.1, -2.1, -0.7], [36.4, -1.8, -2.4]], 90, 0.17),
  ];
  const [a, b, c] = T;
  const line = makeLine(runs, smooth([0, a, a + HOLD, b, b + HOLD, c, c + HOLD, SEA_END], [0.22, 1, 1, 2, 2, 3, 3, 3.98]));
  scene.add(line.group);

  // light from above, drifting dust and three fish
  const beam = paint(64, 256, (cx, w, h) => {
    const gr = cx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(190,240,255,.9)');
    gr.addColorStop(1, 'rgba(190,240,255,0)');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, w, h);
    cx.globalCompositeOperation = 'destination-in';
    const side = cx.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.5, '#000'); side.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = side;
    cx.fillRect(0, 0, w, h);
  });
  const many = PHONE ? 6 : 9;
  const rays = Array.from({ length: many }, (_, i) => {
    const m = new Mesh(new PlaneGeometry(2.6 + (i % 3) * 1.3, 17), new MeshBasicMaterial({ map: beam, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.2, toneMapped: false, fog: false, side: DoubleSide }));
    m.position.set(-8 + (i * 46) / many, 5.6, -4.5 - (i % 3) * 2.4);
    m.rotation.z = 0.3;
    m.renderOrder = 2;
    scene.add(m);
    return m;
  });
  const n = PHONE ? 130 : 260, dust = new BufferGeometry(), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([-10 + r() * 52, -4 + r() * 10, -7 + r() * 10], i * 3);
  dust.setAttribute('position', new BufferAttribute(pos, 3));
  const motes = new Points(dust, new PointsMaterial({ size: 0.13, map: glow('#d8f6ff'), transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }));
  motes.renderOrder = 3;
  scene.add(motes);
  const fish = ([[COLOR.amber, 1.1, 2.9, -2.6, 0.55, 0], [COLOR.coral, 0.85, 1.7, -3.4, -0.7, 2.4], [COLOR.teal, 1.25, -1.9, -2.2, 0.45, 4.4], [COLOR.sky, 0.7, 3.4, -4.4, -0.6, 1.3]] as const)
    .map(([col, k, y, z, speed, off]) => { const f = makeFish(col, k); scene.add(f); return { f, y, z, speed, off }; });

  scene.add(new HemisphereLight('#c6f1ff', '#4f7f86', PHONE ? 2.5 : 2));
  const key = new DirectionalLight('#d9fbff', 1.7);
  key.position.set(-5, 14, 9);
  scene.add(key);

  const path = new CameraPath(SHOTS, -1.9);
  return {
    scene, camera: path.camera,
    fit(q) { path.fit(q); },
    look(t) { path.at(t); },
    signalAt: (t) => line.at(t),
    update({ t, time, dt, on }) {
      const s = line.update(t, on, time, path.camera);
      lamps.forEach((l, i) => {
        l.k += ((on && s >= i + 0.98 ? 1 : 0) - l.k) * Math.min(1, dt * 5);
        l.mat.opacity = l.k;
      });
      const now = CALM ? 3 : time;
      rays.forEach((m, i) => { (m.material as MeshBasicMaterial).opacity = 0.15 + 0.09 * Math.sin(now * 0.5 + i * 1.7); });
      motes.position.set(Math.sin(now * 0.11) * 0.6, Math.sin(now * 0.17) * 0.5, 0);
      // the fish stay near the camera's part of the sea
      const mid = path.camera.position.x;
      for (const q of fish) {
        const loop = ((now * q.speed * 1.5 + q.off * 4 + 400 - mid * 0.4) % 17 + 17) % 17 - 8.5;
        q.f.position.set(mid + loop, q.y + Math.sin(now * 1.1 + q.off) * 0.25, q.z);
        q.f.rotation.y = (q.speed < 0 ? Math.PI : 0) + Math.sin(now * 5 + q.off) * 0.16;
      }
    },
    hot: [], act: {},
  };
}
