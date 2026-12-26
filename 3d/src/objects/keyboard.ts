import { BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { ground, type Materials } from '../shared/materials';
import { add, merge, rbox } from '../shared/shapes';
import { paint } from '../shared/textures';
import { COLOR } from '../story';

const U = 0.33; // size of one key
type Key = { id: string; label: string; x: number; z: number; w: number };
const row = (z: number, keys: (string | [string, number])[]): Key[] => {
  let x = 0;
  return keys.map((k) => {
    const [id, w] = typeof k === 'string' ? [k, 1] : k;
    const key = { id, label: id.length === 1 ? id.toUpperCase() : '', x: x + w / 2, z, w };
    x += w;
    return key;
  });
};
const KEYS = [
  ...row(0, [...'`1234567890-=', ['Backspace', 2]]),
  ...row(1, [['Tab', 1.5], ...'qwertyuiop[]', ['\\', 1.5]]),
  ...row(2, [['CapsLock', 1.75], ...'asdfghjkl;', "'", ['Enter', 2.25]]),
  ...row(3, [['Shift', 2.25], ...'zxcvbnm,./', ['ShiftRight', 2.75]]),
  ...row(4, [['Control', 1.5], ['Alt', 1.5], [' ', 7], ['AltRight', 1.5], ['Fn', 1.5], ['ControlRight', 2]]),
];
const SHIFTED: Record<string, string> = {
  '~': '`', '!': '1', '@': '2', '#': '3', $: '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0',
  _: '-', '+': '=', '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/',
};
const COLS = 15, ROWS = 5;

export function makeKeyboard(m: Materials) {
  const g = new Group();
  g.position.set(-0.25, 0, 2.35);
  const w = COLS * U + 0.36, d = ROWS * U + 0.36;
  const base = new Group();
  base.rotation.x = 0.07;
  base.position.y = 0.17;
  g.add(base);
  add(base, rbox(w, 0.26, d, 0.11, 4), m.ink, 0, 0, 0);
  ground(g, 0, 0, 0.05, w + 0.9, d + 0.9, 0.75);

  // all key caps in one mesh, painted by one picture
  const map = paint(1500, 500, (c, W, H) => {
    const ux = W / COLS, uz = H / ROWS;
    for (const k of KEYS) {
      const col = k.id === 'Enter' ? COLOR.coral : k.id === 'Backspace' ? COLOR.amber : k.label || k.id === ' ' ? '#fbf5e8' : '#c5d0e0';
      c.fillStyle = col;
      c.fillRect((k.x - k.w / 2) * ux, k.z * uz, k.w * ux, uz);
      if (!k.label) continue;
      c.fillStyle = COLOR.ink;
      c.font = '700 50px Bric,"Trebuchet MS",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(k.label, k.x * ux, (k.z + 0.55) * uz);
    }
  });
  const caps = KEYS.map((k) => {
    const cw = k.w * U - 0.045, cd = U - 0.045, ch = 0.2;
    const geo = rbox(cw, ch, cd, 0.055, 2);
    const p = geo.getAttribute('position') as BufferAttribute;
    const uv = geo.getAttribute('uv') as BufferAttribute;
    const kx = (k.x - COLS / 2) * U, kz = (k.z + 0.5 - ROWS / 2) * U;
    for (let i = 0; i < p.count; i++) {
      const top = p.getY(i) > 0 ? 1 : 0;
      const x = p.getX(i) - Math.sign(p.getX(i)) * top * 0.03, z = p.getZ(i) * (1 - top * 0.16);
      p.setXYZ(i, kx + x, p.getY(i) + 0.2, kz + z);
      uv.setXY(i, (kx + x) / (COLS * U) + 0.5, 0.5 - (kz + z) / (ROWS * U));
    }
    return geo;
  });
  // Each corner knows its key, and the shader moves it down. A key press is
  // then one number, not a new shape to send to the graphics chip.
  caps.forEach((c, i) => c.setAttribute('key', new BufferAttribute(new Float32Array(c.getAttribute('position').count).fill(i), 1)));
  const down = { value: new Float32Array(KEYS.length) };
  const mat = new MeshStandardMaterial({ map, roughness: 0.5 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.down = down;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float key; uniform float down[${KEYS.length}];`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= down[int(key + .5)] * .1;');
  };
  const mesh = new Mesh(merge(...caps), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  base.add(mesh);
  const parts = KEYS.map((k) => ({ id: k.id, hold: 0, down: 0 }));

  function press(char: string, hold = 0.09) {
    const shifted = char in SHIFTED || (char.length === 1 && char !== char.toLowerCase());
    const id = SHIFTED[char] ?? (char.length === 1 ? char.toLowerCase() : char);
    for (const p of parts) if (p.id === id || (shifted && p.id === 'Shift')) p.hold = hold;
  }
  function update(dt: number) {
    parts.forEach((p, i) => {
      const goal = p.hold > 0 ? 1 : 0;
      p.hold -= dt;
      p.down += (goal - p.down) * Math.min(1, dt * (goal ? 45 : 18));
      down.value[i] = p.down;
    });
  }
  return { group: g, press, update };
}
