import { Group, Vector3 } from 'three';
import { makeEyes } from '../shared/eyes';
import { label } from '../shared/label';
import { finish, M } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { COLOR, sentences, STORY } from '../story';
import { WALL } from './room';

export const PORT = { x: 38, y: -4.1, z: WALL };
export const PORT_IN = new Vector3(PORT.x, PORT.y - 0.62, WALL + 0.75);

export function makePort() {
  const g = new Group();
  g.position.set(PORT.x, PORT.y, PORT.z);
  add(g, rbox(3.5, 3.3, 0.32, 0.15, 5), M.white, 0, 0, 0.16);
  add(g, rbox(3.1, 2.9, 0.1, 0.05, 3), finish('#e3e8f1'), 0, 0, 0.31, false);
  const eyes = makeEyes(0.3, 0.8, '#c3d0e4');
  eyes.group.position.set(0, 0.92, 0.34);
  g.add(eyes.group);
  // the socket, with its gold pins above the plug
  const dark = finish('#141d33', 'matte');
  add(g, rbox(1.7, 0.95, 0.1, 0.04, 2), dark, 0, -0.42, 0.34, false);
  add(g, rbox(0.8, 0.3, 0.1, 0.04, 2), dark, 0, 0.13, 0.34, false);
  for (let i = 0; i < 6; i++) add(g, rbox(0.1, 0.5, 0.06, 0.02, 1), finish(COLOR.amber), -0.55 + i * 0.22, -0.22, 0.39, false);
  add(g, rbox(0.72, 0.5, 0.6, 0.08, 2), M.steel, 0, -0.62, 0.6);
  const name = live(label({ lines: [STORY.port], w: 1, h: 0.42, size: 0.35 }).mesh);
  name.position.set(1.02, -1.17, 0.365);
  g.add(name);
  bake(g);

  // label tape: each strip is pulled out from the left
  const lines = sentences(STORY.portLine, 16);
  const strips = lines.map((line, i) => {
    const w = 0.5 + line.length * 0.292;
    const s = label({ lines: [line], w, h: 0.78, size: 0.56, back: COLOR.amber, round: 0.05 });
    s.mesh.geometry.translate(w / 2, 0, 0);
    s.mesh.position.set(-2.55, 4.15 - i * 0.92, 0.05 + i * 0.01);
    s.mesh.rotation.z = [0.012, -0.01, 0.014][i % 3];
    g.add(live(s.mesh));
    return s;
  });
  let out = 0;
  return {
    group: g,
    get done() { return out >= lines.length; },
    update(dt: number, awake: boolean, on: boolean, target: Vector3) {
      eyes.update(dt, awake && on, target);
      if (!awake) out = 0;
      else if (on) out = Math.min(lines.length, out + dt / 0.55);
      strips.forEach(({ mesh, map }, i) => {
        const k = Math.min(1, Math.max(0, out - i)), step = Math.ceil(k * 14) / 14;
        mesh.visible = step > 0;
        mesh.scale.x = Math.max(0.001, step);
        map.repeat.x = Math.max(0.001, step); // the words are uncovered, not squeezed
      });
    },
  };
}
