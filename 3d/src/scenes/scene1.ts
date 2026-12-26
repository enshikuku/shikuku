import { Scene } from 'three';
import { makeClock } from '../objects/clock';
import { makeDesk } from '../objects/desk';
import { makeKeyboard } from '../objects/keyboard';
import { makeLamp } from '../objects/lamp';
import { makeMonitor } from '../objects/monitor';
import { makeMouse } from '../objects/mouse';
import { makeMug } from '../objects/mug';
import { makeRoom } from '../objects/room';
import { makeShelf } from '../objects/shelf';
import { makeMaterials } from '../shared/materials';

export function makeScene1(shadowSize: number) {
  const scene = new Scene();
  const m = makeMaterials();
  const room = makeRoom(m, shadowSize);
  const monitor = makeMonitor(m), keyboard = makeKeyboard(m), mouse = makeMouse(m);
  const lamp = makeLamp(m, shadowSize), mug = makeMug(m), clock = makeClock(m);
  scene.add(room.group, makeDesk(m), makeShelf(m), monitor.group, keyboard.group, mouse.group, lamp.group, mug.group, clock.group);

  return {
    scene, monitor, keyboard, clock,
    shadowLights: [room.dusky, lamp.light],
    /** The clock hangs beside the monitor on wide screens and above it on phones. */
    arrange(aspect: number) {
      const tall = aspect < 1;
      clock.group.position.x = tall ? 1.9 : 6.6;
      clock.group.position.y = tall ? 8.9 : 5.3;
    },
    update(time: number, dt: number) {
      keyboard.update(dt);
      mug.update(time);
      clock.update();
    },
  };
}
