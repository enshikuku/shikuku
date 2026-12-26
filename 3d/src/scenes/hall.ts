import {
  Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, Scene, SphereGeometry, type Texture,
} from 'three';
import { makeButton } from '../objects/button';
import { makeBlades } from '../objects/computer';
import type { Part } from '../part';
import { makeCable, makeLine } from '../shared/cable';
import { CameraPath, smooth, type Shot } from '../shared/camera';
import { corners } from '../shared/corners';
import { cue, once } from '../shared/cue';
import { CALM, PHONE } from '../shared/device';
import { makeEyes } from '../shared/eyes';
import { CODE, label } from '../shared/label';
import { makeLcd } from '../shared/lcd';
import { makeLeds } from '../shared/leds';
import { finish, ground, M } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { makeStage } from '../shared/stage';
import { grain, paint, pool } from '../shared/textures';
import { COLOR, rows, sentences, STORY } from '../story';

const FLOOR = -3.6, WALL = -4, EX = 12.5, DX = 25;
const SERVER = 1.6, CODE_AT = 5.7, DB = 10.5, GO = 13;
export const HALL_END = 15;

const SHOTS: Shot[] = [
  { t: 0, look: [-3.6, -0.6, 0], dir: [0.1, 0.1, 1], w: 7, h: 6.6, tall: { w: 6 } },
  { t: SERVER, look: [0, 0, 0], dir: [-0.06, 0.08, 1], w: 7, h: 6.7, tall: { w: 6.1 } },
  { t: 3.9, look: [0, 0, 0], dir: [0.04, 0.07, 1], w: 6.9, h: 6.6, tall: { w: 6 } },
  { t: CODE_AT, look: [EX, 0.35, 0], dir: [-0.04, 0.05, 1], w: 7.6, h: 6.9, tall: { w: 6.35 } },
  { t: 8.3, look: [EX, 0.35, 0], dir: [0.03, 0.04, 1], w: 7.5, h: 6.8, tall: { w: 6.25 } },
  { t: DB, look: [DX, 0.35, 0], dir: [-0.03, 0.1, 1], w: 8, h: 8.2, tall: { w: 6.4 } },
  { t: GO, look: [DX, 0.35, 0], dir: [0.02, 0.09, 1], w: 7.8, h: 8, tall: { w: 6.3 } },
  { t: HALL_END, look: [DX + 6.2, -1.6, WALL], dir: [0, 0.05, 1], w: 1, h: 1 },
];

/** The machine room: the server, the code on it, and the database. */
export function makeHall(env: Texture | null): Part {
  const scene = new Scene(), g = new Group();
  scene.background = new Color('#0f1b36');
  scene.environment = env;
  scene.environmentIntensity = 0.35;

  // the wall goes from navy to deep green, with faint lines of code
  const wall = live(new Mesh(new PlaneGeometry(60, 20), new MeshBasicMaterial({
    toneMapped: false,
    map: paint(PHONE ? 1024 : 2048, PHONE ? 342 : 684, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, 0), k = w / 60, X = (x: number) => (x + 14) * k, Y = (y: number) => h - (y - FLOOR) * k;
      gr.addColorStop(0, '#101b36'); gr.addColorStop(0.5, '#15294c'); gr.addColorStop(0.66, '#123e44'); gr.addColorStop(1, '#0f3a38');
      c.fillStyle = gr;
      c.fillRect(0, 0, w, h);
      c.font = `${0.5 * k}px ${CODE}`;
      c.fillStyle = 'rgba(120,165,235,.17)';
      for (let i = 0; i < 22; i++) for (let j = 0; j < 6; j++) c.fillText(STORY.rain[(i * 5 + j * 3) % STORY.rain.length], (j * 7.6 + ((i * 7) % 5) - 2) * k, i * 0.95 * k);
      pool(c, X(0), Y(0.4), 7 * k, 6 * k, '90,140,235', 0.32);
      pool(c, X(EX), Y(0.6), 7.4 * k, 6 * k, '90,150,235', 0.34);
      pool(c, X(DX), Y(0.4), 7.4 * k, 6.4 * k, '70,205,170', 0.32);
      grain(c, w, h, 5, 8);
    }),
  })));
  wall.position.set(16, FLOOR + 10, WALL);
  wall.renderOrder = 1;
  const floor = live(add(g, new PlaneGeometry(60, 30), finish('#24365e', 'matte'), 16, FLOOR, 11, false));
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 1;
  g.add(wall);
  add(g, rbox(60, 0.6, 0.2, 0.08, 1), finish('#0b1428', 'matte'), 16, FLOOR + 0.3, WALL + 0.1, false);

  /* ---- server ---- */
  const sv = new Group(), f = 1.1;
  add(sv, rbox(5.6, 5.5, 2.2, 0.26, 5), finish('#b9c5d9'), 0, 0, 0);
  add(sv, rbox(5.1, 5, 0.1, 0.05, 2), finish('#d3dcea'), 0, 0, f, false);
  add(sv, rbox(5.7, 0.4, 2.3, 0.12, 3), M.slate, 0, -2.75, 0);
  const fans = [-1.72, 1.72].map((x, i) => {
    add(sv, new CylinderGeometry(0.88, 0.88, 0.1, 40).rotateX(Math.PI / 2), finish('#1a2949'), x, 1.42, f + 0.05, false);
    add(sv, new RingGeometry(0.82, 0.94, 40), M.steel, x, 1.42, f + 0.13, false);
    const b = makeBlades(0.8, COLOR.sky);
    b.position.set(x, 1.42, f + 0.13);
    b.scale.z = 1.4;
    sv.add(b);
    return { b, way: i ? -1 : 1 };
  });
  const sEyes = makeEyes(0.33, 0.84, '#8ea1c4');
  sEyes.group.position.set(0, 1.72, f + 0.04);
  sv.add(sEyes.group);
  const sName = live(label({ lines: [STORY.server], w: 1.5, h: 0.44, size: 0.36 }).mesh);
  sName.position.set(0, 1.08, f + 0.058);
  sv.add(sName);
  add(sv, rbox(5, 2.26, 0.14, 0.06, 3), M.rubber, 0, -0.68, f + 0.03, false);
  const sLcd = makeLcd({ lines: sentences(STORY.serverLine, 17), w: 4.8, h: 2.06, size: 0.64, row: 0.58, who: 'server' });
  sLcd.mesh.position.set(0, -0.68, f + 0.106);
  sv.add(live(sLcd.mesh));
  const sLeds = makeLeds(Array.from({ length: 10 }, (_, i): [number, number, number] => [-1.98 + i * 0.44, -2.16, f + 0.06]), 0.075);
  sv.add(live(sLeds.mesh));
  ground(sv, 0, FLOOR, 0.1, 7.4, 4, 0.8);
  for (const x of [-2.1, 2.1]) add(sv, rbox(0.7, 0.62, 1.8, 0.1, 2), M.slate, x, -3.25, 0);
  g.add(sv);

  /* ---- editor ---- */
  const ed = new Group(), SW = 5.7, SH = 5.7;
  ed.position.set(EX, 0.35, 0);
  add(ed, rbox(SW + 0.3, SH + 0.3, 0.26, 0.12, 4), finish('#6b8dc6'), 0, 0, -0.14);
  add(ed, rbox(0.6, 1.4, 0.3, 0.1), M.steel, 0, -3.3, -0.4);
  add(ed, rbox(3.2, 0.14, 1.9, 0.06), M.steel, 0, FLOOR - 0.35 + 0.08, -0.3);
  ground(ed, 0, FLOOR - 0.35, 0, 5, 3.2, 0.7);
  const head = label({ lines: ['  ' + STORY.file], w: SW, h: 0.8, size: 0.34, back: '#16233c', color: COLOR.sky, font: CODE, weight: 400, align: 'left', pad: 0.1 });
  head.mesh.position.set(0, SH / 2 - 0.4, 0.002);
  ed.add(live(head.mesh));
  const ink = (c: CanvasRenderingContext2D, l: string, x: number, y: number) => {
    // words before a colon are blue, strings yellow, the keyword red
    const cell = c.measureText('MMMMMMMMMM').width / 10;
    for (const m of l.matchAll(/"[^"]*"|const|\w+(?=:)|[^"\w]+|\w+/g)) {
      c.fillStyle = m[0][0] === '"' ? '#ffd27a' : m[0] === 'const' ? '#ff8b80' : l[m.index + m[0].length] === ':' ? COLOR.sky : '#f3f6fb';
      c.fillText(m[0], x + m.index * cell, y);
    }
  };
  const code = makeLcd({ lines: STORY.code, w: SW, h: 3.45, size: 0.247, row: 0.405, align: 'left', pad: 0.18, font: CODE, back: '#16233c', color: '#f3f6fb', scan: false, ink, who: 'code', only: /"([^"]*)"/ });
  code.mesh.position.set(0, SH / 2 - 0.8 - 3.45 / 2, 0.002);
  ed.add(live(code.mesh));
  const box = { w: SW, h: SH - 0.8 - 3.45, size: 0.262, row: 0.36, align: 'left' as const, pad: 0.18, font: CODE, back: '#0c1526', scan: false };
  const NOTHING = /$^/; // these lines are simply there
  const ask = makeLcd({ ...box, lines: [STORY.pressRun], only: NOTHING });
  const ran = makeLcd({ ...box, lines: rows(STORY.ran, 37), only: NOTHING });
  for (const l of [ask, ran]) { l.mesh.position.set(0, -SH / 2 + box.h / 2, 0.002); ed.add(live(l.mesh)); }
  add(ed, rbox(SW, 0.035, 0.02, 0.005, 1), finish(COLOR.sky, 'lit'), 0, SH / 2 - 0.8, 0.005, false, false);
  add(ed, rbox(SW, 0.03, 0.02, 0.005, 1), finish('#3d5a8c', 'lit'), 0, -SH / 2 + box.h, 0.005, false, false);
  const run = makeButton(STORY.run, 1.15, 0.52, COLOR.teal, 0.32);
  run.group.position.set(SW / 2 - 0.82, SH / 2 - 0.4, 0.02);
  ed.add(run.group);
  g.add(ed);

  /* ---- database ---- */
  const db = new Group(), R = 2.75;
  db.position.set(DX, 0, 0);
  const arc = 1.98;
  let linkBox: Mesh | undefined, y = 1.2;
  // the whole line, the link, and one plain layer below them
  const layers = [
    { lines: rows(STORY.dbLine, 21), h: 1.92, size: 0.43, shade: '#2a8f7a' },
    { lines: [STORY.link], h: 1.15, size: 0.5, shade: '#23806d' },
    { lines: [], h: 0.83, size: 0.4, shade: '#1c705f' },
  ].map(({ lines, h, size, shade }, i) => {
    y -= h / 2;
    add(db, new CylinderGeometry(R, R, h, 56), finish(shade), 0, y, 0);
    add(db, new CylinderGeometry(R + 0.05, R + 0.05, 0.09, 56), finish('#0f3a34'), 0, y - h / 2 - 0.05, 0);
    const w = R * arc, front = new CylinderGeometry(R + 0.015, R + 0.015, h - 0.06, 28, 1, true, -arc / 2, arc);
    const l = label({ lines, w, h: h - 0.06, size, row: 0.55, color: '#ffffff' }, front);
    if (i === 1) { // underlined, like the link it is
      const c = l.ctx, t = c.measureText(lines[0]).width;
      c.fillRect(w / 2 - t / 2, h / 2 + 0.2, t, 0.045);
      linkBox = new Mesh(new PlaneGeometry(4.4, 0.8));
      linkBox.position.set(0, y, R);
      linkBox.visible = false;
      db.add(live(linkBox));
    }
    l.mesh.position.y = y;
    l.mesh.renderOrder = 2;
    db.add(live(l.mesh));
    y -= h / 2 + 0.1;
    return { mat: l.mesh.material as MeshBasicMaterial, k: 0 };
  });
  add(db, new CylinderGeometry(R, R, 0.14, 56), finish('#57d0b3'), 0, 1.27, 0);
  add(db, new CylinderGeometry(R + 0.05, R + 0.05, 0.2, 56), finish('#0f3a34'), 0, FLOOR + 0.55, 0);
  add(db, new CylinderGeometry(R * 0.86, R * 0.9, 0.5, 40), M.slate, 0, FLOOR + 0.25, 0);
  ground(db, 0, FLOOR, 0, 8, 6, 0.8);
  const dEyes = makeEyes(0.4, 1.02, '#3aa78e');
  dEyes.group.position.set(0, 1.55, 1.9);
  dEyes.group.rotation.x = -0.18;
  db.add(dEyes.group);
  // the question it was asked, on a screen above it
  const sq = new Group();
  sq.position.set(0, 3.25, -0.2);
  add(sq, rbox(5.6, 1.95, 0.2, 0.1, 3), finish('#0b2625'), 0, 0, -0.11);
  add(sq, rbox(0.22, 2.4, 0.22, 0.08, 2), M.steel, -1.9, -1.9, -0.3);
  add(sq, rbox(0.22, 2.4, 0.22, 0.08, 2), M.steel, 1.9, -1.9, -0.3);
  const sql = makeLcd({ lines: STORY.sql, w: 5.4, h: 1.75, size: 0.36, row: 0.48, align: 'left', pad: 0.24, font: CODE, back: '#0b2625', color: '#bdf0e2', scan: false, who: 'database', only: /'([^']*)'/ });
  sq.add(live(sql.mesh));
  const found = label({ lines: [STORY.found], w: 2.5, h: 0.56, size: 0.34, back: COLOR.amber, round: 0.1, font: CODE });
  found.mesh.position.set(1.35, -0.88, 0.12);
  found.mesh.rotation.z = -0.03;
  found.mesh.renderOrder = 3;
  sq.add(live(found.mesh));
  db.add(sq);
  g.add(db);

  // the way home: a small round port in the wall
  add(g, new CylinderGeometry(0.75, 0.75, 0.14, 32).rotateX(Math.PI / 2), M.white, DX + 6.2, -1.6, WALL + 0.07, false);
  add(g, new CylinderGeometry(0.5, 0.5, 0.05, 28).rotateX(Math.PI / 2), finish('#fdfdfb', 'lit'), DX + 6.2, -1.6, WALL + 0.16, false, false);
  add(g, new SphereGeometry(0.06, 10, 8), finish(COLOR.teal, 'lit'), DX + 6.2, -1, WALL + 0.16, false, false);
  bake(g);
  scene.add(g);

  y = FLOOR + 0.12;
  const runs = [
    makeCable([[-14, y, 0.6], [-9, y, 0.8], [-5.5, y, 0.7], [-3.9, -3, 0.5], [-2.95, -2.2, 0.3]], 90, 0.12),
    makeCable([[2.95, -2.2, 0.3], [3.9, -3, 0.6], [5.6, y, 0.8], [8.4, y, 0.6], [10.6, y, 0.1], [11.9, -3.2, -0.5], [EX, -2.2, -0.5]], 90, 0.12),
    makeCable([[EX, -2.2, -0.5], [13.4, -3.2, -0.4], [15, y, 0.4], [18, y, 0.8], [20.6, y, 0.7], [21.8, -3.1, 0.4], [DX - R - 0.05, -2.4, 0.2]], 90, 0.12),
    makeCable([[DX + R + 0.05, -2.4, 0.2], [28.7, -3.1, 0.2], [29.6, y, -0.4], [30.5, -3.2, -1.9], [DX + 6.15, -2, -3], [DX + 6.2, -1.6, WALL + 0.2]], 80, 0.12),
  ];
  const line = makeLine(runs, smooth([0, SERVER, 4.1, CODE_AT, 8.4, DB, GO, HALL_END], [0.45, 1, 1, 2, 2, 3, 3, 3.98]));
  scene.add(line.group);

  scene.add(new HemisphereLight('#b9ccf5', '#4a5d8c', PHONE ? 1.95 : 1.5));
  const key = new DirectionalLight('#fff0dc', PHONE ? 1.5 : 1.6);
  key.position.set(-5, 9, 12);
  scene.add(key);

  const path = new CameraPath(SHOTS, WALL + 0.7);
  const tick = once('tick', 'database');
  const stages = [
    makeStage('server', [0, -0.4, 0], [5.7, 6.4, 2.3]),
    makeStage('code', [EX, -0.1, 0], [6, 7, 0.4]),
    makeStage('database', [DX, 0.35, 0], [5.6, 7.9, 5.6]),
  ];
  const [A, B, C] = stages;
  let asked = false, known = 0; // seconds since the database was reached
  return {
    scene, camera: path.camera,
    fit(a) { path.fit(a); },
    look(t) { path.at(t); },
    signalAt: (t) => line.at(t),
    update({ t, time, dt, on }) {
      const s = line.update(t, on, time, path.camera), at = line.signal.position;
      const a = A.update(path.camera, s >= 0.995), b = B.update(path.camera, s >= 1.995), c = C.update(path.camera, s >= 2.995);
      sEyes.update(dt, a && on, at);
      sLcd.update(dt, time, a, on);
      sLeds.update(time, a && on);
      if (on && !CALM) for (const q of fans) q.b.rotation.z += q.way * dt * (a ? 4.4 : 0.8);
      code.update(dt, time, b, on);
      if (!b) asked = false; // the next visit starts again
      ask.mesh.visible = !asked;
      ran.mesh.visible = asked;
      ask.update(dt, time, b, on);
      ran.update(dt, time, b && asked, on);
      run.update(dt);
      dEyes.update(dt, c && on, at);
      sql.update(dt, time, c, on);
      known = c && on ? known + dt : 0;
      found.mesh.visible = c && on && sql.done;
      layers.forEach((l, i) => {
        l.k += ((c && on && known > 0.9 + i * 0.75 ? 1 : 0.12) - l.k) * Math.min(1, dt * 6);
        l.mat.opacity = l.k;
      });
      tick(found.mesh.visible);
    },
    hot: [
      { id: 'run', from: CODE_AT - 0.8, to: 9.3, corners: () => corners(run.group) },
      { id: 'work', from: DB - 0.6, to: GO + 0.7, corners: () => corners(linkBox!) },
    ],
    act: { run() { asked = true; run.press(); cue('tick', 'code'); } },
    leave: () => stages.forEach((q) => q.leave()),
    hum: () => (A.live ? 1 : 0),
    quiet: () => (!A.live || sLcd.done) && (!B.live || code.done) && (!C.live || layers[2].k > 0.95),
  };
}
