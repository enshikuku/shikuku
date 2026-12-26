import { CylinderGeometry, Group, SphereGeometry, Vector3 } from 'three';
import { once } from '../shared/cue';
import { makeEyes } from '../shared/eyes';
import { label } from '../shared/label';
import { makeLcd } from '../shared/lcd';
import { makeLeds } from '../shared/leds';
import { finish, ground, M } from '../shared/materials';
import { add, bake, live, merge, rbox } from '../shared/shapes';
import { COLOR, sentences, STORY } from '../story';
import { SHELF } from './shelf';

const W = 4.7, H = 1.9, D = 2.1;
export const ROUTER = { x: 13.6, y: SHELF.top + 0.12 + H / 2, z: -5.85 };
export const ROUTER_IN = new Vector3(ROUTER.x - W / 2 - 0.3, ROUTER.y - 0.45, ROUTER.z);
export const ROUTER_OUT = new Vector3(ROUTER.x + W / 2 + 0.3, ROUTER.y - 0.45, ROUTER.z);

export function makeRouter() {
  const g = new Group();
  g.position.set(ROUTER.x, ROUTER.y, ROUTER.z);
  const front = D / 2;
  add(g, rbox(W, H, D, 0.26, 5), M.ink);
  const foot = (x: number, z: number) => new CylinderGeometry(0.17, 0.2, 0.14, 16).translate(x, -H / 2 - 0.05, z);
  add(g, merge(foot(-1.9, 0.7), foot(1.9, 0.7), foot(-1.9, -0.7), foot(1.9, -0.7)), M.rubber);
  ground(g, 0, -H / 2 - 0.12, 0.05, W + 1.2, D + 1.3, 0.8);
  // plugs on both sides
  const py = ROUTER_IN.y - ROUTER.y;
  add(g, merge(rbox(0.36, 0.34, 0.44, 0.07, 2).translate(-W / 2 - 0.14, py, 0), rbox(0.36, 0.34, 0.44, 0.07, 2).translate(W / 2 + 0.14, py, 0)), M.steel);
  // antennas
  for (const s of [-1, 1]) {
    const a = new Group();
    a.position.set(s * 1.75, H / 2 - 0.02, -0.62);
    a.rotation.z = -s * 0.22;
    add(a, merge(new CylinderGeometry(0.1, 0.13, 1.7, 18).translate(0, 0.95, 0), new SphereGeometry(0.1, 18, 10).translate(0, 1.8, 0)), M.inkSoft);
    add(a, new SphereGeometry(0.2, 20, 14), M.steel);
    g.add(a);
  }
  // top vents
  const slots = [];
  for (let i = 0; i < 7; i++) slots.push(rbox(0.07, 0.03, 1, 0.012, 1).translate(-0.6 + i * 0.2, H / 2 + 0.002, 0));
  add(g, merge(...slots), M.rubber, 0, 0, 0, false);

  // eyes and name
  const eyes = makeEyes(0.27, 0.72, '#5a74a8');
  eyes.group.position.set(-1.5, 0.42, front - 0.02);
  g.add(eyes.group);
  const name = live(label({ lines: [STORY.router], w: 1.2, h: 0.34, size: 0.27, color: '#c9daf5' }).mesh);
  name.position.set(-1.5, -0.07, front + 0.004);
  g.add(name);

  // power button
  add(g, rbox(1.36, 0.54, 0.08, 0.035, 2), M.inkSoft, -1.5, -0.5, front, false);
  const button = live(new Group());
  button.position.set(-1.5, -0.5, front);
  g.add(button);
  add(button, rbox(1.2, 0.42, 0.2, 0.09, 4), finish('#dfe6f1'), 0, 0, 0.05, false);
  const words = label({ lines: [STORY.turnOff], w: 1.12, h: 0.36, size: 0.225, back: '#f4f7fd', round: 0.07 });
  words.mesh.position.z = 0.154;
  button.add(live(words.mesh));

  // the green display
  add(g, rbox(2.86, 1.24, 0.1, 0.045, 3), M.rubber, 0.72, 0.16, front, false);
  const lcd = makeLcd({ lines: sentences(STORY.routerLine, 10), w: 2.66, h: 1.1, size: 0.41, row: 0.34, who: 'router', align: 'left', pad: 0.14 });
  lcd.mesh.position.set(0.72, 0.16, front + 0.054);
  g.add(live(lcd.mesh));
  const leds = makeLeds([0, 1, 2, 3, 4, 5].map((i) => [-0.5 + i * 0.49, -0.68, front]));
  g.add(live(leds.mesh));
  bake(g);

  let pressed = 0;
  const beep = once('beep', 'router');
  return {
    group: g, button,
    get done() { return lcd.done; },
    press() { pressed = 1; },
    setPower(on: boolean) { words.draw([on ? STORY.turnOff : STORY.turnOn], COLOR.ink, on ? '#f4f7fd' : COLOR.amber); },
    update(time: number, dt: number, awake: boolean, on: boolean, target: Vector3) {
      eyes.update(dt, awake && on, target);
      beep(awake && on);
      lcd.update(dt, time, awake && on, on); // without power its screen is simply dark
      leds.update(time, awake && on);
      pressed = Math.max(0, pressed - dt * 4);
      button.position.z = front - Math.sin(Math.min(1, pressed) * Math.PI) * 0.07;
    },
  };
}
