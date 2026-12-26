import { Group } from 'three';
import { label } from '../shared/label';
import { finish } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';

/** A toy push button with words on it. The real HTML button lies over it. */
export function makeButton(text: string, w: number, h: number, back: string, size = h * 0.48) {
  const g = live(new Group()), cap = live(new Group());
  add(g, rbox(w + 0.18, h + 0.18, 0.1, 0.045, 2), finish('#1e2b49'), 0, 0, 0, false);
  add(cap, rbox(w, h, 0.24, 0.1, 4), finish(back), 0, 0, 0, false);
  bake(cap);
  const words = label({ lines: [text], w: w - 0.1, h: h - 0.08, size, back, round: 0.08 });
  words.mesh.position.z = 0.125;
  cap.add(live(words.mesh));
  cap.position.z = 0.1;
  g.add(cap);
  bake(g);
  let pressed = 0;
  return {
    group: g, words,
    press() { pressed = 1; },
    update(dt: number) {
      pressed = Math.max(0, pressed - dt * 4);
      cap.position.z = 0.1 - Math.sin(Math.min(1, pressed) * Math.PI) * 0.08;
    },
  };
}
