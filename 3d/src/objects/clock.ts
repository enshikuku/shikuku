import { Group, type Mesh } from 'three';
import { label } from '../shared/label';
import { finish } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { COLOR, STORY } from '../story';
import { WALL } from './room';

/** Which of the seven strokes each digit lights: top, right two, bottom, left two, middle. */
const DIGITS = [0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111];
const W = 4, H = 1.95;

export const kenyaTime = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(11, 16); // UTC+3 all year

/** A digital wall clock: always the time in Kenya. */
export function makeClock() {
  const g = new Group();
  g.position.z = WALL + 0.02;
  add(g, rbox(W + 0.3, H + 0.3, 0.3, 0.14, 4), finish('#131a2b'), 0, 0, 0.17);
  bake(g);
  const face = label({ lines: [], w: W, h: H, size: 1, back: '#070b16', round: 0.16 });
  const colon = label({ lines: [], w: 0.3, h: 1, size: 1, back: '#070b16' });
  face.mesh.position.z = 0.33;
  colon.mesh.position.set(0, 0.19, 0.335);
  g.add(live(face.mesh), live(colon.mesh));

  const c = face.ctx, dw = 0.56, dh = 1.06, t = 0.135;
  const stroke = (x: number, y: number, w: number, h: number) => {
    const r = Math.min(w, h) / 2;
    c.beginPath();
    c.roundRect(x, y, w, h, r * 0.7);
    c.fill();
  };
  function digit(n: number, x: number, y: number) {
    const v = (dh - t * 3) / 2, p = 0.012;
    const parts = [
      [x + t * 0.75, y, dw - t * 1.5, t], [x + dw - t, y + t * 0.75, t, v + t * 0.5], [x + dw - t, y + t * 1.75 + v, t, v + t * 0.5],
      [x + t * 0.75, y + dh - t, dw - t * 1.5, t], [x, y + t * 1.75 + v, t, v + t * 0.5], [x, y + t * 0.75, t, v + t * 0.5],
      [x + t * 0.75, y + v + t, dw - t * 1.5, t],
    ];
    for (const lit of [false, true]) parts.forEach(([a, b, w, h], i) => {
      if (!!(DIGITS[n] & (1 << i)) !== lit) return;
      c.fillStyle = lit ? COLOR.led : '#0f1d25';
      c.shadowColor = '#4dff97';
      c.shadowBlur = lit ? 16 : 0;
      stroke(a + p, b + p, w - p * 2, h - p * 2);
    });
    c.shadowBlur = 0;
  }
  let shown = '';
  function paint() {
    const now = kenyaTime();
    if (now === shown) return;
    shown = now;
    face.draw([]);
    const y = 0.25, xs = [0.46, 1.16, W - 1.16 - dw, W - 0.46 - dw];
    [0, 1, 3, 4].forEach((k, i) => digit(+now[k], xs[i], y));
    c.fillStyle = '#a9c0e6';
    c.font = '600 0.33px Bric,"Trebuchet MS",sans-serif';
    c.textAlign = 'center';
    c.fillText(STORY.kenya, W / 2, 1.76);
    face.map.needsUpdate = true;
  }
  const k = colon.ctx;
  colon.draw([]);
  k.fillStyle = COLOR.led;
  k.shadowColor = '#4dff97';
  k.shadowBlur = 14;
  for (const y of [0.3, 0.7]) { k.beginPath(); k.arc(0.15, y, 0.085, 0, 7); k.fill(); }
  paint();
  return {
    group: g,
    update() {
      paint();
      (colon.mesh as Mesh).visible = Date.now() % 1000 < 500;
    },
  };
}
