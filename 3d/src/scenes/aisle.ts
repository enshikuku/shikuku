import { Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, type Texture } from 'three';
import type { Part } from '../part';
import { makeCable, makeLine } from '../shared/cable';
import { CameraPath, smooth, type Shot } from '../shared/camera';
import { PHONE } from '../shared/device';
import { makeEyes } from '../shared/eyes';
import { label } from '../shared/label';
import { makeLcd } from '../shared/lcd';
import { makeLeds } from '../shared/leds';
import { finish, M } from '../shared/materials';
import { makeStage } from '../shared/stage';
import { add, bake, live, rbox } from '../shared/shapes';
import { glow, grain, paint, pool } from '../shared/textures';
import { sentences, STORY } from '../story';

const GAP = 15, FLOOR = -3.2, RACK = { w: 2.75, h: 6.2, d: 2 }, SIDE = 1.95;
const T = [1.7, 4.6, 6.6], GO = [3, 5, 9]; // the signal stops at each pair of racks
export const AISLE_END = 11;

const SHOTS: Shot[] = [
  { t: 0, look: [0, 0.6, 5], dir: [0, 0.05, 1], w: 6.4, h: 6.6, tall: { w: 6.4 } },
  ...T.flatMap((t, i): Shot[] => [
    { t, look: [0, 0.35, -i * GAP], dir: [-0.02, 0.05, 1], w: 7.4, h: 7, tall: { w: 6.85 } },
    { t: GO[i], look: [0, 0.35, -i * GAP], dir: [0.02, 0.045, 1], w: 7.2, h: 6.8, tall: { w: 6.75 } },
  ]),
  // out under the wide screen, along the cable
  { t: AISLE_END - 1, look: [0, -1.15, -2 * GAP], dir: [0, 0, 1], w: 2, h: 2.9, tall: { w: 1.5 } },
  { t: AISLE_END, look: [0, -1.15, -2 * GAP - 9], dir: [0, 0, 1], w: 1, h: 2.2 },
];

/** A dark aisle. The racks wake up as the signal passes, and the last two
    carry one wide screen with the words. */
export function makeAisle(env: Texture | null): Part {
  const scene = new Scene(), g = new Group();
  scene.background = new Color('#0b1428');
  scene.fog = new Fog('#0b1428', 14, 46);
  scene.environment = env;
  scene.environmentIntensity = 0.25;

  // floor tiles with a cool sheen down the middle
  const tiles = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#22335a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14203c';
    c.lineWidth = 7;
    for (let i = 0; i <= 2; i++) { c.strokeRect(i * 256 - 256, 0, 256, 256); c.strokeRect(i * 256 - 256, 256, 256, 256); }
    grain(c, w, h, 8, 6);
  }, [7, 20]);
  const floor = live(add(g, new PlaneGeometry(26, 76), finish('#ffffff', 'matte', tiles), 0, FLOOR, -20, false));
  floor.rotation.x = -Math.PI / 2;
  const sheen = live(new Mesh(new PlaneGeometry(4.6, 60), new MeshBasicMaterial({ map: glow('#4f7fd6'), transparent: true, opacity: 0.4, depthWrite: false })));
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(0, FLOOR + 0.02, -16);
  sheen.renderOrder = 1;
  g.add(sheen);

  // the featured racks turn towards the visitor
  const leds: [number, number, number][] = [], body = finish('#aebbd2'), unit = finish('#1b2a4b'), dark = finish('#101a33', 'matte');
  const racks = Array.from({ length: 6 }, (_, i) => {
    const left = i % 2 === 0, k = new Group(), f = RACK.d / 2;
    k.position.set((left ? -1 : 1) * SIDE, FLOOR + RACK.h / 2 + 0.1, -Math.floor(i / 2) * GAP);
    k.rotation.y = left ? 0.16 : -0.16;
    add(k, rbox(RACK.w, RACK.h, RACK.d, 0.16, 4), body);
    add(k, rbox(RACK.w - 0.24, RACK.h - 0.3, 0.1, 0.05, 2), dark, 0, 0, f, false);
    for (const y of [-0.62, -1.14, -1.66, -2.18, -2.7]) {
      add(k, rbox(RACK.w - 0.42, 0.42, 0.14, 0.06, 2), unit, 0, y, f + 0.05, false);
      add(k, rbox(0.75, 0.05, 0.04, 0.02, 1), M.slate, -0.68, y, f + 0.13, false);
    }
    add(k, rbox(RACK.w - 0.3, 1.16, 0.16, 0.06, 2), M.rubber, 0, 0.75, f + 0.03, false);
    const eyes = makeEyes(0.3, 0.78, '#5b74a6');
    eyes.group.position.set(0, 2.2, f + 0.04);
    k.add(eyes.group);
    // its own little screen shows only dots of light
    const dots = makeLeds(Array.from({ length: 27 }, (_, n): [number, number, number] => [-0.96 + (n % 9) * 0.24, 0.45 + Math.floor(n / 9) * 0.3, f + 0.115]), 0.05);
    k.add(live(dots.mesh));
    const lights = makeLeds([-0.62, -1.14, -1.66, -2.18, -2.7].flatMap((y) => [0.2, 0.44, 0.68, 0.92].map((x): [number, number, number] => [x, y, f + 0.13])), 0.055);
    k.add(live(lights.mesh));
    g.add(k);
    return { eyes, dots, lights };
  });

  // one wide screen across the last two
  const wide = new Group();
  wide.position.set(0, 0.8, -2 * GAP + 1.46);
  add(wide, rbox(5.92, 2.06, 0.16, 0.07, 3), M.rubber);
  add(wide, rbox(6, 2.14, 0.1, 0.05, 2), body, 0, 0, -0.05);
  const lcd = makeLcd({ lines: sentences(STORY.rackLine, 17), w: 5.74, h: 1.88, size: 0.76, row: 0.76, who: 'racks' });
  lcd.mesh.position.z = 0.086;
  wide.add(live(lcd.mesh));
  g.add(wide);

  // plain racks along both walls, far enough back to stay quiet
  for (let z = 6; z > -46; z -= 3) for (const s of [-1, 1]) {
    const x = s * (4.6 + (PHONE ? 0 : 0.4));
    add(g, rbox(2, 7.4, 2.8, 0.1, 1), finish('#1a2747', 'matte'), x + s, FLOOR + 3.7, z, false);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) if ((i * 5 + j * 3 + z) % 4) leds.push([x - 0.01, FLOOR + 0.8 + i * 0.72, z - 0.8 + j * 0.7]);
  }
  const far = makeLeds(leds, 0.045);
  g.add(live(far.mesh));
  // cool light bars on the ceiling lead the eye down the aisle
  for (let z = 4; z > -40; z -= 5) add(g, rbox(1.5, 0.05, 2.6, 0.02, 1), finish('#9fc0f5', 'lit'), 0, 5.1, z, false, false);
  add(g, rbox(26, 0.2, 76, 0.05, 1), dark, 0, 5.3, -20, false, false);
  // the door at the end
  const door = live(new Mesh(new PlaneGeometry(9, 8), new MeshBasicMaterial({ map: paint(128, 128, (c) => pool(c, 64, 64, 64, 64, '110,160,240', 0.9)), transparent: true, depthWrite: false, fog: false })));
  door.position.set(0, 0, -2 * GAP - 9.4);
  g.add(door);
  const sign = label({ lines: [STORY.centre], w: 3.6, h: 0.86, size: 0.56, back: '#16244a', color: '#cfe0ff', round: 0.14 });
  sign.mesh.position.set(0, 3.55, 1.6);
  g.add(live(sign.mesh));
  add(g, rbox(3.8, 1.06, 0.14, 0.06, 2), M.slate, 0, 3.55, 1.5, false);
  for (const x of [-1.4, 1.4]) add(g, rbox(0.05, 1.3, 0.05, 0.02, 1), M.steel, x, 4.6, 1.5, false);
  bake(g);
  scene.add(g);

  const y = FLOOR + 0.12;
  const run = makeCable([[0.3, y, 26], [-0.2, y, 18], [0.2, y, 10], [0.25, y, 2], [-0.2, y, -4], [0.22, y, -10], [-0.2, y, -16], [0.2, y, -22], [-0.15, y, -28], [0, y, -34], [0, y, -40]], 240, 0.13);
  const near = T.map((_, i) => run.where((p) => p.z < -i * GAP + 1.5));
  const line = makeLine([run], smooth([0, ...T.flatMap((t, i) => [t, GO[i]]), AISLE_END], [run.where((p) => p.z < 7), ...near.flatMap((u) => [u, u + 0.004]), 0.95]), '?', 0.3);
  scene.add(line.group);
  scene.add(new HemisphereLight('#9db7ee', '#2b3c66', PHONE ? 1.7 : 1.35));
  const key = new DirectionalLight('#cfdcff', 1.25);
  key.position.set(1.5, 7, 9);
  scene.add(key);

  const path = new CameraPath(SHOTS, -1e9, 46);
  // from the first racks the screen is only a small spot far away, so it counts as gone
  const stage = makeStage('racks', [0, 0.8, -2 * GAP + 1.46], [6, 2.14, 0.2], 24);
  return {
    scene, camera: path.camera,
    fit(a) { path.fit(a); },
    look(t) { path.at(t); },
    signalAt: (t) => line.at(t),
    update({ t, time, dt, on }) {
      line.update(t, on, time, path.camera);
      far.update(time, on);
      racks.forEach((r, i) => {
        const lit = t >= T[i >> 1] - 0.25 + (i % 2) * 0.75; // left first, then right
        r.eyes.update(dt, lit && on, line.signal.position);
        r.dots.update(time, lit && on);
        r.lights.update(time, lit && on);
      });
      lcd.update(dt, time, stage.update(path.camera, t >= T[2] - 0.25), on);
    },
    hot: [], act: {},
    leave: () => stage.leave(),
    hum: () => 1,
    quiet: () => !stage.live || lcd.done,
  };
}
