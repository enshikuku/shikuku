import { Color, DirectionalLight, Group, HemisphereLight, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from 'three';
import { PHONE } from '../shared/device';
import { finish } from '../shared/materials';
import { add, bake, live, merge, rbox } from '../shared/shapes';
import { dusk, grain, paint, pool, wood } from '../shared/textures';

/* One unit is about 10 cm. The desk top is y = 0. */
export const FLOOR = -7.4;
export const WALL = -7.5;
const LEFT = -15, WIDE = 65, H = 26;

/** The evening-blue wall. All light on it is painted once: the strip behind
    the desk, the lamp, and a soft pool over each device. */
const wallPicture = () => paint(PHONE ? 1024 : 2048, PHONE ? 410 : 820, (c, w, h) => {
  const k = w / WIDE, X = (x: number) => (x - LEFT) * k, Y = (y: number) => h - (y - FLOOR) * k;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#182440');
  g.addColorStop(0.6, '#253a63');
  g.addColorStop(1, '#1c2b4b');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // the light strip: a bright thin line that fades upwards
  pool(c, X(-0.2), Y(0.2), 13.5 * k, 6 * k, '214,122,72', 0.72, true);
  pool(c, X(-0.2), Y(0), 11.5 * k, 2.4 * k, '255,186,116', 0.8, true);
  pool(c, X(-5), Y(5), 7 * k, 6 * k, '205,140,92', 0.3, true);
  for (const [x, y] of [[13.6, -1.6], [27.5, -1.8], [38, -2.2]]) pool(c, X(x), Y(y), 8 * k, 5.8 * k, '196,120,78', 0.5, true);
  grain(c, w, h, 5, 4);
});

export function makeRoom(shadowSize: number) {
  const g = new Group();
  const map = wallPicture();
  const wall = PHONE ? new MeshBasicMaterial({ map, toneMapped: false })
    : new MeshLambertMaterial({ color: '#1b2947', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.86 });
  const back = live(add(g, new PlaneGeometry(WIDE, H), wall, LEFT + WIDE / 2, FLOOR + H / 2, WALL, false));
  const side = live(add(g, new PlaneGeometry(60, H), PHONE ? new MeshBasicMaterial({ color: '#1f3054' }) : new MeshLambertMaterial({ color: '#2f4675' }), LEFT, FLOOR + H / 2, WALL + 30, false));
  side.rotation.y = Math.PI / 2;
  const boards = wood('#7d5640', '#472c1c', 33, 6, [8, 6]);
  const floor = live(add(g, new PlaneGeometry(WIDE, 60), finish('#ffffff', 'matte', boards), LEFT + WIDE / 2, FLOOR, WALL + 30, false));
  floor.rotation.x = -Math.PI / 2;
  // drawn after everything in front of them, so hidden parts cost nothing
  for (const o of [back, side, floor]) o.renderOrder = 1;

  const trim = finish('#2d4169', 'matte');
  add(g, rbox(WIDE, 1, 0.22, 0.09, 2), trim, LEFT + WIDE / 2, FLOOR + 0.5, WALL + 0.11, false);
  add(g, rbox(0.22, 1, 60, 0.09, 2), trim, LEFT + 0.11, FLOOR + 0.5, WALL + 30, false);

  // the window on the left wall, with the last of the daylight
  const win = new Group();
  win.position.set(LEFT + 0.05, 4.2, -1.2);
  win.rotation.y = Math.PI / 2;
  live(add(win, new PlaneGeometry(7, 8.4), new MeshBasicMaterial({ map: dusk(), color: new Color(0.8, 0.8, 0.92) }), 0, 0, 0.02, false, false));
  const bar = (w: number, h: number, x: number, y: number) => rbox(w, h, 0.36, 0.08, 2).translate(x, y, 0.18);
  add(win, merge(
    bar(7.6, 0.5, 0, 4.3), bar(8.2, 0.42, 0, -4.35), bar(0.5, 8.9, -3.6, 0), bar(0.5, 8.9, 3.6, 0),
    bar(0.24, 8.4, 0, 0), bar(7, 0.24, 0, 0.8),
  ), finish('#b9c3d8', 'matte'), 0, 0, 0, false);
  g.add(win);
  bake(g);

  // light: dim evening air, and one soft key light with the only shadows
  g.add(new HemisphereLight('#b9c6ea', '#8a6148', PHONE ? 1.9 : 1.05));
  const key = new DirectionalLight('#ffe6cb', PHONE ? 1.7 : 1.5);
  key.position.set(-9, 17, 15);
  key.target.position.set(9, -2, -4);
  key.castShadow = true;
  const c = key.shadow.camera;
  c.left = -27; c.right = 32; c.top = 14; c.bottom = -16; c.near = 1; c.far = 60;
  key.shadow.mapSize.set(shadowSize * 2, shadowSize);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  key.shadow.radius = 4;
  g.add(key, key.target);
  return { group: g, key };
}
