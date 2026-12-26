import { CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SpotLight, Vector3 } from 'three';
import { PHONE } from '../shared/device';
import { finish, ground, M } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { BRIC, CODE } from '../shared/label';
import { paint } from '../shared/textures';
import { COLOR, STORY } from '../story';

export const SCREEN = { w: 6, h: 3.75, y: 3.35, z: -0.55 };
const PX = 1152, PY = 720;
const SHARP = PHONE ? 0.8 : 1; // real size of the picture
/** Where things sit on the screen picture, in its pixels. The real HTML input
    and button are laid over the same boxes. */
export const BOX = { x: 156, y: 236, w: 840, h: 124 };
export const BUTTON = { x: 436, y: 430, w: 280, h: 104 };
/** The cable plugs in here, at the back. */
export const MONITOR_PORT = new Vector3(0.9, 2.5, -1.35);

export type Typed = { text: string; from: number; to: number; caret: boolean; focus: boolean; hover: boolean };

export function makeMonitor() {
  const g = new Group();
  const { w, h, y, z } = SCREEN;
  // a slim panel with thin edges, and a small box at the back
  add(g, rbox(w + 0.24, h + 0.3, 0.17, 0.08, 4), M.slate, 0, y - 0.03, z - 0.09);
  add(g, rbox(2.9, 1.7, 0.4, 0.16, 4), M.slate, 0, y - 0.7, z - 0.36);
  // port and plug at the back
  add(g, rbox(0.7, 0.42, 0.1, 0.04, 2), M.rubber, MONITOR_PORT.x, MONITOR_PORT.y, z - 0.58);
  add(g, rbox(0.42, 0.3, 0.42, 0.07, 2), M.steel, MONITOR_PORT.x, MONITOR_PORT.y, z - 0.72);
  // stand
  add(g, rbox(0.5, 2.3, 0.16, 0.07), M.steel, 0, 1.15, z - 0.6);
  add(g, rbox(2.3, 0.09, 1.5, 0.04), M.steel, 0, 0.05, z - 0.35);
  ground(g, 0, 0, z - 0.35, 3.4, 2.5, 0.7);
  add(g, new CylinderGeometry(0.035, 0.035, 0.02, 10).rotateX(Math.PI / 2), finish(COLOR.teal, 'lit'), w / 2 - 0.1, y - h / 2 - 0.09, z, false, false);
  bake(g);

  // the lit picture
  let ctx!: CanvasRenderingContext2D;
  const map: CanvasTexture = paint(PX * SHARP, PY * SHARP, (c) => { ctx = c; c.scale(SHARP, SHARP); }, undefined, true);
  const glass = live(new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, toneMapped: false })));
  glass.position.set(0, y, z + 0.002);
  g.add(glass);

  const pill = (x: number, py: number, pw: number, ph: number) => {
    ctx.beginPath();
    ctx.roundRect(x, py, pw, ph, ph / 2);
  };
  function page() {
    const c = ctx;
    c.fillStyle = '#fdfdfb';
    c.fillRect(0, 0, PX, PY);
    c.fillStyle = '#e3e8f0';
    c.fillRect(0, 0, PX, 86);
    [COLOR.coral, COLOR.amber, COLOR.teal].forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(48 + i * 44, 43, 14, 0, 7);
      c.fill();
    });
  }
  /** The answer: the photo and the name. */
  function answer(photo?: HTMLImageElement) {
    page();
    const c = ctx;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'center';
    c.fillStyle = '#1b6b59';
    c.font = `700 46px ${CODE}`;
    c.fillText(STORY.ok, PX / 2, 60);
    const R = 186, x = 250, y = 398;
    c.save();
    c.beginPath();
    c.arc(x, y, R, 0, 7);
    c.fillStyle = '#e3e8f0';
    c.fill();
    c.clip();
    if (photo) c.drawImage(photo, x - R, y - R, R * 2, R * 2);
    c.restore();
    c.lineWidth = 16;
    c.strokeStyle = COLOR.amber;
    c.beginPath();
    c.arc(x, y, R, 0, 7);
    c.stroke();
    c.textAlign = 'left';
    c.fillStyle = COLOR.ink;
    c.font = `800 146px ${BRIC}`;
    c.fillText(STORY.yeah, 482, 350);
    c.fillText(STORY.thatsMe, 482, 486);
    c.font = `600 50px ${BRIC}`;
    c.fillText(STORY.fullName, 486, 576, PX - 510);
    map.needsUpdate = true;
  }
  function draw(t: Typed) {
    const c = ctx;
    page();
    // search box
    c.lineWidth = 9;
    c.strokeStyle = t.focus ? COLOR.coral : COLOR.ink;
    c.fillStyle = '#fff';
    pill(BOX.x, BOX.y, BOX.w, BOX.h);
    c.fill();
    c.stroke();
    c.strokeStyle = COLOR.ink;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(BOX.x + 66, BOX.y + 55, 20, 0, 7);
    c.stroke();
    c.beginPath();
    c.moveTo(BOX.x + 82, BOX.y + 71);
    c.lineTo(BOX.x + 100, BOX.y + 89);
    c.stroke();
    // text, kept in view when it is longer than the box
    c.save();
    c.beginPath();
    c.rect(BOX.x + 122, BOX.y + 10, BOX.w - 160, BOX.h - 20);
    c.clip();
    c.font = '56px Consolas,Menlo,"DejaVu Sans Mono",monospace';
    c.textBaseline = 'middle';
    const width = (n: number) => c.measureText(t.text.slice(0, n)).width;
    const x0 = BOX.x + 126 - Math.max(0, width(t.to) - (BOX.w - 185));
    const my = BOX.y + BOX.h / 2 + 3;
    if (t.focus && t.from !== t.to) {
      c.fillStyle = '#ffd994';
      c.fillRect(x0 + width(t.from), my - 38, width(t.to) - width(t.from), 72);
    }
    c.fillStyle = COLOR.ink;
    c.fillText(t.text, x0, my);
    if (t.caret) c.fillRect(x0 + width(t.to) + 2, my - 36, 5, 68);
    c.restore();
    // button
    c.fillStyle = t.hover ? '#ffc05a' : COLOR.amber;
    pill(BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h);
    c.fill();
    c.fillStyle = COLOR.ink;
    c.font = '700 50px Bric,"Trebuchet MS",sans-serif';
    c.textAlign = 'center';
    c.fillText(STORY.search, BUTTON.x + BUTTON.w / 2, BUTTON.y + BUTTON.h / 2 + 9);
    c.textAlign = 'left';
    map.needsUpdate = true;
  }

  // the cool light the screen throws on the desk
  if (!PHONE) {
    const light = new SpotLight('#9dbfff', 60, 14, 1.2, 1, 1.5);
    light.position.set(0, y + 0.5, z + 0.1);
    light.target.position.set(0, -1.5, 4.5);
    g.add(light, light.target);
  }

  /** A box of the picture, as its four corners in the world. */
  const corners = (b: { x: number; y: number; w: number; h: number }) =>
    [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([px, py]) =>
      new Vector3((px / PX - 0.5) * w, y + (0.5 - py / PY) * h, z));
  return { group: g, draw, answer, corners };
}
