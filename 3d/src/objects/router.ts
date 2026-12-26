import {
  CylinderGeometry, Group, InstancedMesh, Matrix4, Color, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, Vector3, type CanvasTexture,
} from 'three';
import { makeEyes } from '../shared/eyes';
import { ground, type Materials } from '../shared/materials';
import { add, merge, rbox } from '../shared/shapes';
import { paint } from '../shared/textures';
import { COLOR, STORY } from '../story';
import { SHELF } from './shelf';

const W = 4.7, H = 1.9, D = 2.1;
export const ROUTER = { x: 13.6, y: SHELF.top + 0.12 + H / 2, z: -5.85 };
export const ROUTER_IN = new Vector3(ROUTER.x - W / 2 - 0.3, ROUTER.y - 0.45, ROUTER.z);
export const ROUTER_OUT = new Vector3(ROUTER.x + W / 2 + 0.3, ROUTER.y - 0.45, ROUTER.z);

/** Breaks a line into rows of about the same length. */
function rows(line: string, most: number) {
  const out: string[] = [''];
  for (const word of line.split(' ')) {
    const i = out.length - 1;
    if (out[i] && (out[i] + ' ' + word).length > most) out.push(word);
    else out[i] += (out[i] ? ' ' : '') + word;
  }
  return out;
}

export function makeRouter(m: Materials, calm: boolean) {
  const g = new Group();
  g.position.set(ROUTER.x, ROUTER.y, ROUTER.z);
  const front = D / 2;
  add(g, rbox(W, H, D, 0.26, 5), m.ink);
  const foot = (x: number, z: number) => new CylinderGeometry(0.17, 0.2, 0.14, 16).translate(x, -H / 2 - 0.05, z);
  add(g, merge(foot(-1.9, 0.7), foot(1.9, 0.7), foot(-1.9, -0.7), foot(1.9, -0.7)), m.rubber);
  ground(g, 0, -H / 2 - 0.12, 0.05, W + 1.2, D + 1.3, 0.8);
  // plugs on both sides
  const py = ROUTER_IN.y - ROUTER.y;
  add(g, merge(rbox(0.36, 0.34, 0.44, 0.07, 2).translate(-W / 2 - 0.14, py, 0), rbox(0.36, 0.34, 0.44, 0.07, 2).translate(W / 2 + 0.14, py, 0)), m.steel);
  // antennas
  for (const s of [-1, 1]) {
    const a = new Group();
    a.position.set(s * 1.75, H / 2 - 0.02, -0.62);
    a.rotation.z = -s * 0.22;
    add(a, merge(new CylinderGeometry(0.1, 0.13, 1.7, 18).translate(0, 0.95, 0), new SphereGeometry(0.1, 18, 10).translate(0, 1.8, 0)), m.inkSoft);
    add(a, new SphereGeometry(0.2, 20, 14), m.steel);
    g.add(a);
  }
  // top vents
  const slots = [];
  for (let i = 0; i < 7; i++) slots.push(rbox(0.07, 0.03, 1, 0.012, 1).translate(-0.6 + i * 0.2, H / 2 + 0.002, 0));
  add(g, merge(...slots), m.rubber, 0, 0, 0, false);

  // eyes and name
  const eyes = makeEyes(0.27, 0.72, new MeshStandardMaterial({ color: '#5a74a8', roughness: 0.5 }), calm);
  eyes.group.position.set(-1.5, 0.42, front - 0.02);
  g.add(eyes.group);
  const name = paint(256, 96, (c) => {
    c.fillStyle = '#c9daf5';
    c.font = '700 60px Bric,"Trebuchet MS",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(STORY.router, 128, 54);
  });
  add(g, new PlaneGeometry(0.86, 0.32), new MeshBasicMaterial({ map: name, transparent: true }), -1.5, -0.07, front + 0.004, false, false);

  // power button
  const button = new Group();
  button.position.set(-1.5, -0.5, front);
  g.add(button);
  add(g, rbox(1.36, 0.54, 0.08, 0.035, 2), m.inkSoft, -1.5, -0.5, front, false);
  let bctx!: CanvasRenderingContext2D;
  const bmap: CanvasTexture = paint(360, 132, (c) => { bctx = c; });
  const paintButton = (on: boolean) => {
    bctx.fillStyle = on ? '#ffffff' : COLOR.amber;
    bctx.fillRect(0, 0, 360, 132);
    bctx.fillStyle = COLOR.ink;
    bctx.font = '700 68px Bric,"Trebuchet MS",sans-serif';
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    bctx.fillText(on ? STORY.turnOff : STORY.turnOn, 180, 76);
    bmap.needsUpdate = true;
  };
  paintButton(true);
  const capMat = new MeshStandardMaterial({ color: '#dfe6f1', roughness: 0.4 });
  const cap = add(button, rbox(1.2, 0.42, 0.2, 0.09, 4), capMat, 0, 0, 0.05, false);
  add(button, new PlaneGeometry(1.08, 0.33), new MeshStandardMaterial({ map: bmap, roughness: 0.45, emissive: '#ffffff', emissiveMap: bmap, emissiveIntensity: 0.12 }), 0, 0, 0.153, false);

  // the green display
  add(g, rbox(2.86, 1.24, 0.1, 0.045, 3), m.rubber, 0.72, 0.16, front, false);
  // The whole line is painted once. The shader then uncovers it letter by
  // letter, so typing costs nothing.
  const lines = rows(STORY.routerLine, 13);
  const CW = 768, CH = 318, SIZE = 105, LEFT = 40, ROW = 93;
  let cell = 0;
  const lcd = paint(CW, CH, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, CW, CH);
    c.font = `${SIZE}px VT,Consolas,monospace`;
    c.textBaseline = 'middle';
    c.fillStyle = COLOR.led;
    c.shadowColor = '#4dff97';
    c.shadowBlur = 9;
    cell = c.measureText('M').width; // every letter has the same width
    lines.forEach((l, i) => c.fillText(l, LEFT, CH / 2 + (i - (lines.length - 1) / 2) * ROW));
  });
  const starts = lines.map((_, i) => lines.slice(0, i).reduce((n, l) => n + l.length + 1, 0));
  const u = {
    shown: { value: 0 }, lit: { value: 0 }, cursor: { value: 0 },
    starts: { value: starts }, lengths: { value: lines.map((l) => l.length) }, led: { value: new Color(COLOR.led) },
  };
  const glass = new MeshStandardMaterial({ color: '#000000', roughness: 0.25, emissive: '#ffffff', emissiveMap: lcd });
  glass.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    const n = lines.length, top = CH / 2 - (n / 2) * ROW;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float shown, lit, cursor; uniform float starts[${n}], lengths[${n}]; uniform vec3 led;`)
      .replace('#include <emissivemap_fragment>', `
        vec2 px = vec2(vEmissiveMapUv.x, 1. - vEmissiveMapUv.y) * vec2(${CW}., ${CH}.);
        float col = (px.x - ${LEFT}.) / ${cell.toFixed(3)};
        int row = int(clamp(floor((px.y - ${top.toFixed(1)}) / ${ROW}.), 0., ${n - 1}.));
        float here = shown - starts[row];
        vec3 ink = texture2D(emissiveMap, vEmissiveMapUv).rgb * step(col, here);
        float inRow = fract((px.y - ${top.toFixed(1)}) / ${ROW}.);
        float block = step(here + .08, col) * step(col, here + .88) * step(.14, inRow) * step(inRow, .86)
          * step(0., here) * step(here, lengths[row]) * step(px.y, ${(top + n * ROW).toFixed(1)});
        ink += led * block * cursor;
        ink += vec3(.003, .018, .009);
        ink *= .86 + .14 * step(.4, fract(px.y / 6.));
        totalEmissiveRadiance = mix(vec3(.0015, .003, .002), ink, lit);`);
  };
  add(g, new PlaneGeometry(2.66, 1.1), glass, 0.72, 0.16, front + 0.052, false, false);

  // the row of lights
  const N = 6, tint = new Color(), dim = new Color('#24324a');
  const colours = [COLOR.teal, COLOR.amber, COLOR.sky, COLOR.teal, COLOR.amber, COLOR.sky].map((c) => new Color(c));
  const leds = new InstancedMesh(new SphereGeometry(0.066, 14, 10), new MeshBasicMaterial(), N);
  for (let i = 0; i < N; i++) {
    leds.setMatrixAt(i, new Matrix4().makeTranslation(-0.5 + i * 0.49, -0.68, front));
    leds.setColorAt(i, dim);
  }
  g.add(leds);

  let typed = 0, blinkAt = 0, pressed = 0;
  const total = lines.join(' ').length;
  return {
    group: g, eyes,
    /** The mesh the pointer can press, and where its real button goes. */
    cap,
    press() { pressed = 1; },
    setPower: paintButton,
    get done() { return typed >= total; },
    update(time: number, dt: number, awake: boolean, power: boolean, target: Vector3) {
      const alive = awake && power;
      eyes.update(dt, alive, target);
      typed = alive ? (calm ? total : Math.min(total, typed + dt / 0.045)) : awake ? typed : 0;
      u.shown.value = Math.floor(typed);
      u.lit.value = alive ? 1 : 0;
      u.cursor.value = typed < total || (!calm && time % 1 < 0.5) ? 1 : 0;
      if (time > blinkAt || !alive) {
        blinkAt = time + 0.13;
        for (let i = 0; i < N; i++) {
          const on = alive && (i === 0 || calm || Math.sin(time * (5 + i * 2.3) + i * 9) > -0.25);
          leds.setColorAt(i, tint.copy(on ? colours[i] : dim));
        }
        leds.instanceColor!.needsUpdate = true;
      }
      pressed = Math.max(0, pressed - dt * 4);
      button.position.z = front - Math.sin(Math.min(1, pressed) * Math.PI) * 0.07;
    },
  };
}
