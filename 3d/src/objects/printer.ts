import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { CALM } from '../shared/device';
import { makeEyes } from '../shared/eyes';
import { label } from '../shared/label';
import { ground, M } from '../shared/materials';
import { add, bake, live, merge, rbox } from '../shared/shapes';
import { COLOR, rows, STORY } from '../story';
import { makeButton } from './button';
import { CABINET } from './shelf';

const W = 5, H = 1.95, D = 2.5, PW = 3.7, PH = 3.1;
export const PRINTER = { x: 27.5, y: CABINET.top + 0.1 + H / 2, z: -5.5 };
export const PRINTER_IN = new Vector3(PRINTER.x - W / 2 - 0.3, PRINTER.y - 0.5, PRINTER.z);
export const PRINTER_OUT = new Vector3(PRINTER.x + W / 2 + 0.3, PRINTER.y - 0.5, PRINTER.z);
const FEED = 2.3; // seconds for one page

/** Deals the jokes in a random order. Each comes once before any comes again,
    and never twice in a row. `n` is the number of pages printed so far. */
export function makeDeck(all: string[]) {
  let deck: string[] = [], last = '';
  return (n: number) => {
    if (!deck.length) {
      deck = [...all];
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    }
    // the page that counts waits until there is something to count
    const i = Math.max(0, deck.findIndex((p) => p !== last && (n >= 5 || !p.includes('{n}'))));
    [last] = deck.splice(i, 1);
    return last.replace('{n}', String(n));
  };
}

export function makePrinter() {
  const g = new Group(), front = D / 2;
  g.position.set(PRINTER.x, PRINTER.y, PRINTER.z);
  add(g, rbox(W, H, D, 0.28, 5), M.white);
  add(g, rbox(W + 0.06, 0.26, D + 0.06, 0.1, 3), M.ink, 0, -H / 2 + 0.24, 0);
  // the slot on top
  add(g, rbox(PW + 0.6, 0.16, 0.7, 0.07, 3), M.ink, 0, H / 2 + 0.02, 0.1);
  add(g, rbox(PW + 0.2, 0.05, 0.22, 0.02, 1), M.rubber, 0, H / 2 + 0.1, 0.1, false);
  ground(g, 0, -H / 2 - 0.08, 0.05, W + 1.2, D + 1.2, 0.8);
  add(g, merge(rbox(0.36, 0.34, 0.44, 0.07, 2).translate(-W / 2 - 0.14, -0.5, 0), rbox(0.36, 0.34, 0.44, 0.07, 2).translate(W / 2 + 0.14, -0.5, 0)), M.steel);

  const eyes = makeEyes(0.31, 0.8, '#c3d0e4');
  eyes.group.position.set(-0.05, 0.22, front - 0.02);
  g.add(eyes.group);
  const name = live(label({ lines: [STORY.printer], w: 1.5, h: 0.44, size: 0.36 }).mesh);
  name.position.set(-1.6, 0.2, front + 0.006);
  g.add(name);
  const button = makeButton(STORY.print, 1.25, 0.6, COLOR.teal);
  button.group.position.set(1.55, 0.2, front);
  g.add(button.group);

  // the paper: it rises from the slot and bends back as it grows
  // rows of about the same length, so no word is left alone and none touches the holes
  const words = (page: string) => page.split(/(?<=[.?!]) /).flatMap((l) => {
    let most = 17;
    const n = rows(l, most).length;
    while (rows(l, most - 1).length === n && rows(l, most - 1).every((r) => r.length < most)) most--;
    return rows(l, most);
  });
  const sheet = label({ lines: words(STORY.firstPage), w: PW, h: PH, size: 0.43, row: 0.56, weight: 600, back: '#fffdf6' });
  const holes = () => {
    const c = sheet.ctx;
    c.fillStyle = '#dccba6';
    for (let y = 0.16; y < PH; y += 0.31) for (const x of [0.13, PW - 0.13]) { c.beginPath(); c.arc(x, y, 0.05, 0, 7); c.fill(); }
  };
  holes();
  const u = { out: { value: 0 }, fly: { value: 0 } };
  const mat = sheet.mesh.material as MeshBasicMaterial;
  mat.side = DoubleSide;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float out_, fly; varying float vUp;'.replace('out_', 'outLen'))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float up = max(0., outLen - (${(PH / 2).toFixed(2)} - position.y));
        vUp = up;
        transformed.y = up * (1. - up * .012) + fly * 4.;
        transformed.z = -.05 * up - .036 * up * up - fly * 1.5 + sin(fly * 9. + position.x) * fly * .5;
        transformed.x += fly * fly * 5.;`);
    s.uniforms.outLen = u.out;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= .8 + .2 * smoothstep(0., .8, vUp);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'paper';
  const paper = live(new Mesh(new PlaneGeometry(PW, PH, 1, 24), mat));
  paper.position.set(0, H / 2 + 0.06, 0.1);
  paper.frustumCulled = false;
  g.add(paper);
  bake(g);

  const joke = makeDeck(STORY.jokes);
  let page = STORY.firstPage, text = page, printed = 0, fed = 0, flying = 0, next = false;
  const load = (p: string) => {
    if (p === page) return;
    page = p;
    sheet.draw(words(page));
    holes();
    sheet.map.needsUpdate = true;
  };
  return {
    group: g, button: button.group,
    get busy() { return next || flying > 0 || fed < 1; },
    /** The paper is moving. */
    get feeding() { return fed > 0 && fed < 1; },
    /** The page that was printed last. */
    get text() { return text; },
    /** The Print button: the old page flies off and a new one is printed.
        While it prints, more presses do nothing. */
    print() {
      if (this.busy) return false;
      button.press();
      next = true;
      return true;
    },
    update(dt: number, awake: boolean, on: boolean, target: Vector3) {
      eyes.update(dt, awake && on, target);
      button.update(dt);
      if (!awake) { // every visit starts with the first page
        next = false;
        flying = fed = 0;
        load(STORY.firstPage);
      } else if (next) {
        flying = CALM || !fed ? 1 : flying + dt / 0.6;
        if (flying >= 1) {
          next = false;
          flying = fed = 0;
          load(joke(printed + 1));
        }
      } else if (on) {
        if (!fed) { printed++; text = page; }
        fed = CALM ? 1 : Math.min(1, fed + dt / FEED);
      }
      // line by line: a quick feed, then a short stop
      const n = 6, k = fed * n, step = Math.floor(k), part = Math.min(1, (k - step) / 0.55);
      u.out.value = Math.min(1, (step + part * part * (3 - 2 * part)) / n) * PH;
      u.fly.value = next ? flying : 0;
      paper.visible = u.out.value > 0;
    },
  };
}
