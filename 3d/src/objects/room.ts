import {
  Color, DirectionalLight, Group, HemisphereLight, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight,
} from 'three';
import type { Materials } from '../shared/materials';
import { add, merge, rbox } from '../shared/shapes';
import { dusk, wallpaper } from '../shared/textures';

/* One unit is about 10 cm. The desk top is y = 0. */
export const FLOOR = -7.4;
export const WALL = -7.5;
const LEFT = -15;

export function makeRoom(m: Materials, shadowSize: number) {
  const g = new Group();
  const wall = (w: number) =>
    new MeshStandardMaterial({ map: wallpaper([w / 3.6, 5]), roughness: 0.9, envMapIntensity: 0.5 });
  const H = 26;
  add(g, new PlaneGeometry(65, H), wall(65), LEFT + 32.5, FLOOR + H / 2, WALL, false);
  add(g, new PlaneGeometry(60, H), wall(60), LEFT, FLOOR + H / 2, WALL + 30, false).rotation.y = Math.PI / 2;
  const floor = add(g, new PlaneGeometry(65, 60), m.floor, LEFT + 32.5, FLOOR, WALL + 30, false);
  floor.rotation.x = -Math.PI / 2;

  // skirting board
  add(g, rbox(65, 1, 0.22, 0.09, 2), m.trim, LEFT + 32.5, FLOOR + 0.5, WALL + 0.11);
  add(g, rbox(0.22, 1, 60, 0.09, 2), m.trim, LEFT + 0.11, FLOOR + 0.5, WALL + 30, false);

  // the window on the left wall, with the last of the daylight
  const win = new Group();
  win.position.set(LEFT + 0.05, 4.2, -1.2);
  win.rotation.y = Math.PI / 2;
  add(win, new PlaneGeometry(7, 8.4), new MeshBasicMaterial({ map: dusk(), color: new Color(0.85, 0.85, 0.95) }), 0, 0, 0.02, false, false);
  const bar = (w: number, h: number, x: number, y: number) => rbox(w, h, 0.36, 0.08, 2).translate(x, y, 0.18);
  add(win, merge(
    bar(7.6, 0.5, 0, 4.3), bar(8.2, 0.42, 0, -4.35), bar(0.5, 8.9, -3.6, 0), bar(0.5, 8.9, 3.6, 0),
    bar(0.24, 8.4, 0, 0), bar(7, 0.24, 0, 0.8),
  ), m.trim).castShadow = false;
  g.add(win);

  // light: dim evening air, dusk from the window side, and the lamp's glow off the walls
  g.add(new HemisphereLight('#b9c3e6', '#6b4a36', 0.8));
  const dusky = new DirectionalLight('#aebfee', 0.75);
  dusky.position.set(-6, 17, 16);
  dusky.target.position.set(6, -2, -4);
  dusky.castShadow = true;
  const c = dusky.shadow.camera;
  c.left = -20; c.right = 20; c.top = 13; c.bottom = -13; c.near = 1; c.far = 50;
  dusky.shadow.mapSize.set(shadowSize, shadowSize);
  dusky.shadow.bias = -0.0006;
  dusky.shadow.normalBias = 0.04;
  dusky.shadow.radius = 5;
  g.add(dusky, dusky.target);
  const bounce = new PointLight('#ffc182', 30, 40, 1.45);
  bounce.position.set(-4.6, 4.6, 0.6);
  g.add(bounce);
  return { group: g, dusky };
}
