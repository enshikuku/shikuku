import { Scene, Vector3, type Camera } from 'three';
import { makeClock } from '../objects/clock';
import { DESK, makeDesk } from '../objects/desk';
import { makeKeyboard } from '../objects/keyboard';
import { makeLamp } from '../objects/lamp';
import { makeMonitor, MONITOR_PORT } from '../objects/monitor';
import { makeMouse } from '../objects/mouse';
import { makeMug } from '../objects/mug';
import { FLOOR, makeRoom } from '../objects/room';
import { makeRouter, ROUTER, ROUTER_IN, ROUTER_OUT } from '../objects/router';
import { makeShelf, SHELF } from '../objects/shelf';
import { makeCable, makeSignal } from '../shared/cable';
import { smooth, type Shot } from '../shared/camera';
import { makeMaterials } from '../shared/materials';

/* The trip is a timeline in seconds. Everything that moves is worked out from
   the time on it, so it plays the same forwards, backwards and when scrolled. */
export const TIME = { leave: 2.7, edge: 5.2, low: 8.2, router: 11, on: 15.6, end: 19.6 };

export const SHOTS: Shot[] = [
  { t: 0, look: [0, 2.35, 0], dir: [0, 0.18, 1], w: 7, h: 8.2, tall: { look: [0, 2.7, 0], w: 6.9 } },
  { t: 1.9, look: [0.4, 2.3, -0.6], dir: [0.85, 0.34, 0.62], w: 6.6, h: 7, tall: { w: 6.4 } },
  { t: 3.8, look: [1.0, 1.7, -1.9], dir: [0.86, 0.42, -0.36], w: 4.6, h: 4.8, tall: { dir: [0.95, 0.42, -0.24], w: 4.2 } },
  { t: 5.8, look: [2.2, -0.9, -4], dir: [0.9, 0.52, -0.1], w: 5, h: 5.6, tall: { w: 4.4 } },
  { t: 8.4, look: [6.6, -4.3, -5.4], dir: [0.72, 0.36, 0.62], w: 6, h: 5.6, tall: { w: 5 } },
  { t: 10.8, look: [ROUTER.x, -2.2, ROUTER.z], dir: [-0.05, 0.17, 1], w: 6.6, h: 4.5, tall: { w: 5.7 } },
  { t: TIME.on, look: [ROUTER.x, -2.2, ROUTER.z], dir: [0.02, 0.16, 1], w: 6.4, h: 4.35, tall: { w: 5.6 } },
  { t: TIME.end - 0.4, look: [17.6, -3.5, ROUTER.z], dir: [0.12, 0.2, 1], w: 7, h: 5.4, tall: { w: 5.8 } },
];

export function makeScene1(shadowSize: number, calm: boolean) {
  const scene = new Scene();
  const m = makeMaterials();
  const room = makeRoom(m, shadowSize);
  const monitor = makeMonitor(m), keyboard = makeKeyboard(m), mouse = makeMouse(m);
  const lamp = makeLamp(m, shadowSize), mug = makeMug(m), clock = makeClock(m), router = makeRouter(m, calm);
  scene.add(room.group, makeDesk(m), makeShelf(m), monitor.group, keyboard.group, mouse.group, lamp.group, mug.group, clock.group, router.group);
  if (calm) mug.still();

  const back = DESK.back, inZ = ROUTER_IN.z;
  const first = makeCable([
    [0.95, 2.35, -1.95], [1.1, 1.2, -2.35], [1.3, 0.35, -2.75], [1.55, 0.13, back - 0.12], [1.75, -0.7, back - 0.42],
    [2.1, -3, -4], [3.2, -5.2, -4.6], [5.2, -6.1, -5.1], [7.1, -5.7, -5.4], [8.3, -4.5, -5.6],
    [8.85, -3.55, -5.75], [9.35, SHELF.top + 0.11, -5.85], [10, SHELF.top + 0.11, inZ], [10.5, -3.25, inZ], ROUTER_IN.toArray() as [number, number, number],
  ], MONITOR_PORT.clone());
  const r = SHELF.right;
  const second = makeCable([
    [ROUTER_OUT.x + 0.45, ROUTER_OUT.y - 0.12, inZ], [ROUTER_OUT.x + 1, SHELF.top + 0.11, inZ + 0.1], [r - 0.35, SHELF.top + 0.11, inZ + 0.25], [r + 0.16, SHELF.top - 0.06, inZ + 0.3],
    [r + 0.45, -4.6, inZ + 0.35], [r + 1, -6.4, inZ + 0.4], [r + 2.3, FLOOR + 0.12, inZ + 0.5], [r + 6, FLOOR + 0.12, inZ + 0.3], [r + 16, FLOOR + 0.12, inZ + 0.6],
  ], ROUTER_OUT.clone());
  const signal = makeSignal();
  scene.add(first.mesh, second.mesh, signal.group);

  // where the signal is at each moment: 0 to 1 on the first cable, 1 to 2 on the second
  const over = first.where((p) => p.z < back - 0.1), low = first.where((p) => p.x > 6.4);
  const last = second.where((p) => p.y < -4.9);
  const journey = smooth([0, TIME.leave, TIME.edge, TIME.low, TIME.router, TIME.on, TIME.end - 0.2], [0, 0, over, low, 1, 1, 1 + last]);
  const p = new Vector3();
  const pointAt = (s: number) => (s <= 1 ? first.curve.getPointAt(Math.min(1, s), p) : second.curve.getPointAt(s - 1, p));

  return {
    scene, monitor, keyboard, clock, router, mouse,
    shadowLights: [room.dusky, lamp.light],
    /** The clock hangs beside the monitor on wide screens and above it on phones. */
    arrange(aspect: number) {
      const tall = aspect < 1;
      clock.group.position.x = tall ? 1.9 : 6.6;
      clock.group.position.y = tall ? 8.35 : 5.3;
    },
    /** Where the signal is, or null while it is inside the monitor or router. */
    signalAt(t: number) {
      const s = journey(t);
      return s > 0.02 && Math.abs(s - 1) > 0.03 ? pointAt(s).clone() : null;
    },
    update(t: number, time: number, dt: number, power: boolean, camera: Camera) {
      keyboard.update(dt);
      mug.update(time);
      clock.update();
      let s = journey(t);
      const awake = s >= 0.999;
      if (!power) s = Math.min(s, 0.985); // the signal waits at the router's door
      first.lit.value = Math.min(1, s);
      second.lit.value = Math.max(0, s - 1);
      signal.place(pointAt(s), s > 0.002 && Math.abs(s - 1) > 0.006, time, camera);
      router.update(time, dt, awake, power, signal.position);
    },
  };
}
