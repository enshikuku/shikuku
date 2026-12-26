import { Color, Scene, Vector3, type Texture } from 'three';
import { makeClock } from '../objects/clock';
import { makeComputer } from '../objects/computer';
import { DESK, makeDesk } from '../objects/desk';
import { makeHeadphones } from '../objects/headphones';
import { makeKeyboard } from '../objects/keyboard';
import { makeLamp } from '../objects/lamp';
import { makeMonitor, MONITOR_PORT } from '../objects/monitor';
import { makeMouse } from '../objects/mouse';
import { makeMug } from '../objects/mug';
import { makePort, PORT, PORT_IN } from '../objects/port';
import { makePrinter, PRINTER, PRINTER_IN, PRINTER_OUT } from '../objects/printer';
import { FLOOR, makeRoom } from '../objects/room';
import { makeRouter, ROUTER, ROUTER_IN, ROUTER_OUT } from '../objects/router';
import { CABINET, makeShelf, SHELF } from '../objects/shelf';
import type { Part } from '../part';
import { makeCable, makeLine, type Point } from '../shared/cable';
import { CameraPath, UPRIGHT, smooth, type Shot } from '../shared/camera';
import { corners } from '../shared/corners';
import { PHONE } from '../shared/device';
import { makeStage } from '../shared/stage';

/* The desk, the router, the printer and the port on the wall. The trip starts
   here at 0 and comes back at BACK. */
export const LEAVE = 2.2, ROUTER_AT = 9.2, PRINT_AT = 15.2, PORT_AT = 20.9, OUT = 24.6, BACK = 40, DONE = 43;

export const SHOTS: Shot[] = [
  { t: 0, look: [0, 2.5, 0], dir: [0, 0.16, 1], w: 13, h: 8.5, upright: 13, tall: { look: [0, 2.45, 0], dir: [0, 0.26, 1], w: 6.9 } },
  { t: 1.6, look: [0.4, 2.3, -0.6], dir: [0.85, 0.34, 0.62], w: 6.6, h: 7, tall: { w: 6.4 } },
  { t: 3.3, look: [1.0, 1.7, -1.9], dir: [0.8, 0.56, -0.34], w: 4.6, h: 4.8, tall: { dir: [0.86, 0.56, -0.22], w: 4.2 } },
  { t: 5, look: [2.2, -0.9, -4], dir: [0.9, 0.52, -0.1], w: 5, h: 5.6, tall: { w: 4.4 } },
  { t: 7.2, look: [6.6, -4.3, -5.4], dir: [0.72, 0.36, 0.62], w: 6, h: 5.6, tall: { w: 5 } },
  { t: ROUTER_AT - 0.1, look: [ROUTER.x, -2.2, ROUTER.z], dir: [-0.05, 0.17, 1], w: 6.6, h: 4.5, tall: { w: 5.7 } },
  { t: 11.3, look: [ROUTER.x, -2.2, ROUTER.z], dir: [0.02, 0.16, 1], w: 6.4, h: 4.35, tall: { w: 5.6 } },
  { t: 13.2, look: [20.6, -4.6, -5], dir: [0.12, 0.24, 1], w: 6.6, h: 5.6, tall: { w: 5.4 } },
  { t: PRINT_AT, look: [PRINTER.x, -2.05, PRINTER.z], dir: [-0.05, 0.13, 1], w: 7, h: 6.2, tall: { w: 5.9 } },
  { t: 17.7, look: [PRINTER.x, -1.95, PRINTER.z], dir: [0.03, 0.12, 1], w: 6.8, h: 5.9, tall: { w: 5.8 } },
  { t: 19.3, look: [33, -4.4, -5.4], dir: [0.06, 0.18, 1], w: 7, h: 6, tall: { w: 5.6 } },
  { t: PORT_AT, look: [PORT.x, -2.75, PORT.z], dir: [-0.04, 0.08, 1], w: 7, h: 6.9, tall: { w: 5.9 } },
  { t: 23.2, look: [PORT.x, -2.75, PORT.z], dir: [0.02, 0.07, 1], w: 6.8, h: 6.7, tall: { w: 5.8 } },
  { t: OUT, look: [PORT.x, PORT.y - 0.3, PORT.z], dir: [0, 0.1, 1], w: 1.1, h: 1.2 },
];
const HOME: Shot[] = [
  { t: BACK, look: [0, 3.35, 0], dir: [0, 0.02, 1], w: 3.4, h: 2.2, tall: { w: 2 } },
  { t: BACK + 2.4, look: [0, 1.5, 0], dir: [0, 0.15, 1], w: 14, h: 10.4, upright: 13.8, tall: { look: [0, 1.6, 0], dir: [0, 0.2, 1], w: 6.9 } },
  { t: DONE, look: [0, 1.5, 0], dir: [0, 0.15, 1], w: 14, h: 10.4, upright: 13.8, tall: { look: [0, 1.6, 0], dir: [0, 0.2, 1], w: 6.9 } },
];

export function makeRoomPart(env: Texture | null) {
  const scene = new Scene();
  scene.background = new Color('#1b2947');
  scene.environment = env;
  scene.environmentIntensity = 0.42;
  const room = makeRoom(PHONE ? 1024 : 2048);
  const monitor = makeMonitor(), keyboard = makeKeyboard(), mouse = makeMouse(), lamp = makeLamp(), mug = makeMug();
  const clock = makeClock(), computer = makeComputer(), headphones = makeHeadphones();
  const router = makeRouter(), printer = makePrinter(), port = makePort();
  scene.add(room.group, makeDesk(), makeShelf());
  for (const o of [monitor, keyboard, mouse, lamp, mug, clock, computer, headphones, router, printer, port]) scene.add(o.group);

  const inZ = ROUTER_IN.z, lie = SHELF.top + 0.11, r = SHELF.right, floor = FLOOR + 0.12, on = CABINET.top + 0.12;
  const first = makeCable([
    MONITOR_PORT.toArray() as Point, [0.95, 2.35, -1.85], [1.1, 1.2, -2.35], [1.3, 0.35, -2.75], [1.55, 0.13, DESK.back - 0.12], [1.75, -0.7, DESK.back - 0.42],
    [2.1, -3, -4], [3.2, -5.2, -4.6], [5.2, -6.1, -5.1], [7.1, -5.7, -5.4], [8.3, -4.5, -5.6],
    [8.85, -3.55, -5.75], [9.35, lie, -5.85], [10, lie, inZ], [10.5, -3.25, inZ], ROUTER_IN.toArray() as Point,
  ], 260);
  const second = makeCable([
    ROUTER_OUT.toArray() as Point, [ROUTER_OUT.x + 0.45, ROUTER_OUT.y - 0.12, inZ], [ROUTER_OUT.x + 1, lie, inZ + 0.1], [r - 0.35, lie, inZ + 0.25], [r + 0.16, lie - 0.17, inZ + 0.3],
    [r + 0.45, -4.6, inZ + 0.35], [r + 0.9, -6.4, inZ + 0.4], [r + 1.9, floor, inZ + 0.5], [r + 3.4, floor, inZ + 0.6], [r + 4.9, -6.7, inZ + 0.6],
    [CABINET.left - 0.35, -5.1, inZ + 0.5], [CABINET.left + 0.05, on + 0.03, inZ + 0.4], PRINTER_IN.toArray() as Point,
  ], 200);
  const x = CABINET.right;
  const third = makeCable([
    PRINTER_OUT.toArray() as Point, [x - 0.1, on + 0.02, PRINTER.z + 0.1], [x + 0.35, -5.2, PRINTER.z + 0.2], [x + 0.8, -6.6, PRINTER.z + 0.3], [x + 1.8, floor, PRINTER.z + 0.5],
    [x + 3.6, floor, PRINTER.z + 0.7], [x + 5.6, floor, PRINTER.z + 0.5], [PORT.x - 0.4, -6.5, PORT_IN.z + 1.1], [PORT.x - 0.02, -5.2, PORT_IN.z + 0.75], PORT_IN.toArray() as Point,
  ], 180);
  const over = first.where((p) => p.z < DESK.back - 0.1), low = first.where((p) => p.x > 6.4);
  const journey = smooth(
    [0, LEAVE, 4.4, 6.9, ROUTER_AT, 11.3, PRINT_AT, 17.7, PORT_AT, OUT],
    [0, 0, over, low, 1, 1, 2, 2, 3, 3],
  );
  const line = makeLine([first, second, third], journey);
  scene.add(line.group);

  const edge = new Vector3();
  const stages = {
    desk: makeStage('search', [0, 3.3, -0.55], [6.3, 4.1, 0.3]),
    router: makeStage('router', [ROUTER.x, ROUTER.y + 0.9, ROUTER.z], [4.8, 3.8, 2.1]),
    printer: makeStage('printer', [PRINTER.x, PRINTER.y + 1.5, PRINTER.z], [5, 5, 2.5]),
    port: makeStage('port', [PORT.x, PORT.y + 1.4, PORT.z], [5, 6.2, 0.8]),
    answer: makeStage('answer', [0, 3.3, -0.55], [6.3, 4.1, 0.3]),
  };
  const { desk, router: R, printer: P, port: O, answer } = stages;
  const trip = new CameraPath(SHOTS, -6.7), home = new CameraPath(HOME);
  const { camera } = trip;
  home.camera = camera;
  return {
    scene, camera, shadow: room.key,
    monitor, keyboard, router, printer, desk, answer,
    leave() { for (const q of Object.values(stages)) q.leave(); },
    fit(aspect: number) {
      trip.fit(aspect);
      home.fit(aspect);
      // upright phones: the clock hangs over the monitor, and the small things stand closer
      const tall = aspect < UPRIGHT;
      clock.group.position.set(tall ? 0 : 7.6, tall ? 7.2 : 5.9, clock.group.position.z);
      clock.group.scale.setScalar(tall ? 1.02 : 0.9);
      // nearly square windows: closer to the monitor, so it is never cut off
      if (!tall) for (const [path, at] of [[trip, 0], [home, DONE]] as const) {
        path.at(at);
        while (clock.group.position.x > 6 && edge.set(clock.group.position.x + 2.1, 5.9, clock.group.position.z).project(path.camera).x > 0.97) clock.group.position.x -= 0.1;
      }
      computer.group.position.set(tall ? 6.4 : 5.6, 0, -1.7);
      computer.group.rotation.y = -0.2;
      mug.group.position.set(tall ? 2.35 : 5.35, 0, tall ? 4.1 : 1.6);
      headphones.group.position.set(tall ? -2.75 : -4.6, 0, tall ? 4 : 1.2);
      headphones.group.rotation.y = 0.35;
      headphones.group.scale.setScalar(tall ? 0.72 : 1);
    },
    look(t) { (t >= BACK ? home : trip).at(t); },
    signalAt: (t) => (t < BACK ? line.at(t) : null),
    update({ t, time, dt, on: power }) {
      const back = t >= BACK;
      keyboard.update(dt);
      mug.update(time);
      clock.update();
      computer.update(dt);
      const s = back ? 3 : line.update(t, power, time, camera, true);
      if (back) line.update(OUT, false, time, camera, power);
      const at = line.signal.position;
      if (!power) { // the signal waits at the router's door, and the rest is dark
        first.lit.value = Math.min(first.lit.value, 0.985);
        second.lit.value = third.lit.value = 0;
        if (s < 0.97 && !back) line.update(t, true, time, camera, true);
      }
      desk.update(camera, !back && t < 0.3);
      answer.update(camera, t > BACK + 1.2);
      router.update(time, dt, R.update(camera, !back && s >= 0.999), power, at);
      printer.update(dt, P.update(camera, !back && s >= 1.999), power, at);
      port.update(dt, O.update(camera, !back && s >= 2.99), power, at);
    },
    hot: [
      { id: 'power', from: ROUTER_AT - 1.2, to: 12.4, corners: () => corners(router.button) },
      { id: 'print', from: PRINT_AT - 0.8, to: 18.9, corners: () => corners(printer.button) },
    ],
    act: { print: () => P.live && printer.print() },
    busy: () => P.live && printer.busy,
    quiet: () => (!R.live || router.done) && (!P.live || !printer.busy) && (!O.live || port.done),
  } satisfies Part & Record<string, unknown>;
}
