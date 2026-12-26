import { CapsuleGeometry, CatmullRomCurve3, Group, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { makeCable } from '../shared/cable';
import { CALM } from '../shared/device';
import { label } from '../shared/label';
import { finish, M } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { COLOR, sentences, STORY } from '../story';

/** A small island with one person who has no signal yet. */
export function makeIsland() {
  const g = new Group();
  add(g, new SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(2.55, 0.95, 1.7), finish('#efcd88', 'matte'), 0, -0.12, 0);
  add(g, new SphereGeometry(0.34, 12, 8).scale(1.3, 0.8, 1), finish('#8f98a8', 'matte'), 1.75, 0.3, 0.95);
  add(g, new SphereGeometry(0.2, 12, 8).scale(1.2, 0.8, 1), finish('#a7afbd', 'matte'), 1.35, 0.3, 1.25);
  // palm
  const trunk = new CatmullRomCurve3([new Vector3(1.15, 0.5, -0.25), new Vector3(1.32, 1.5, -0.25), new Vector3(1.2, 2.5, -0.2), new Vector3(1.02, 3.1, -0.15)]);
  add(g, new TubeGeometry(trunk, 14, 0.13, 8), finish('#96643a', 'matte'));
  const leaf = finish('#3f9d6b', 'matte');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3, dx = Math.cos(a), dz = Math.sin(a);
    const c = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(dx * 0.6, 0.28, dz * 0.6), new Vector3(dx * 1.25, 0.02, dz * 1.25), new Vector3(dx * 1.55, -0.45, dz * 1.55)]);
    const geo = new TubeGeometry(c, 10, 0.17, 6);
    const p = geo.getAttribute('position');
    for (let k = 0; k < p.count; k++) { // flat leaves that end in a point
      const ring = Math.floor(k / 7) / 10, q = c.getPoint(ring), thin = Math.sin(Math.PI * Math.min(1, ring * 0.86 + 0.14));
      p.setXYZ(k, q.x + (p.getX(k) - q.x) * 1.5 * thin, q.y + (p.getY(k) - q.y) * 0.25, q.z + (p.getZ(k) - q.z) * 1.5 * thin);
    }
    geo.computeVertexNormals();
    add(g, geo, leaf, 1.02, 3.1, -0.15);
  }
  for (const [x, z] of [[0.86, 0], [1.14, 0.06]]) add(g, new SphereGeometry(0.13, 12, 10), finish('#6d4525'), x, 2.96, z);
  // a wooden sign in the sand
  const SIGN = { x: -1.42, y: 1.22, z: 1.45 }, wood = finish('#8a5a33', 'matte');
  add(g, rbox(2.72, 1.5, 0.1, 0.05, 2), wood, SIGN.x, SIGN.y, SIGN.z);
  for (const x of [-0.8, 0.8]) add(g, rbox(0.16, 2.1, 0.12, 0.05, 2), wood, SIGN.x + x, SIGN.y - 0.8, SIGN.z - 0.09);
  bake(g);

  // the person: holds the phone up, looking for a signal
  const person = live(new Group());
  person.position.set(0.2, 0.82, 0.35);
  const skin = finish('#7a4a2b');
  add(person, new CapsuleGeometry(0.27, 0.5, 6, 18), M.coral, 0, 0.72, 0);
  add(person, new SphereGeometry(0.27, 22, 16), skin, 0, 1.5, 0);
  add(person, new SphereGeometry(0.275, 22, 10, 0, Math.PI * 2, 0, 1.25), finish('#1d1512', 'matte'), 0, 1.53, -0.03).rotation.x = -0.35;
  for (const s of [-1, 1]) {
    add(person, new CapsuleGeometry(0.1, 0.3, 4, 10), finish('#33466c'), s * 0.14, 0.16, 0);
    add(person, new SphereGeometry(0.035, 8, 6), finish('#111522'), s * 0.095, 1.54, 0.25, false);
  }
  const limb = (from: Vector3, to: Vector3) => new TubeGeometry(new CatmullRomCurve3([from, from.clone().lerp(to, 0.5), to]), 4, 0.075, 8);
  add(person, limb(new Vector3(-0.2, 0.98, 0.04), new Vector3(-0.62, 1.62, 0.16)), skin);
  add(person, new SphereGeometry(0.095, 10, 8), skin, -0.62, 1.64, 0.16);
  add(person, rbox(0.3, 0.5, 0.06, 0.05, 2), M.inkSoft, -0.63, 1.94, 0.18);
  bake(person);
  const low = live(add(person, limb(new Vector3(0.22, 0.95, 0.04), new Vector3(0.45, 0.45, 0.12)), skin));
  const high = live(add(person, limb(new Vector3(0.22, 0.95, 0.04), new Vector3(0.6, 1.65, 0.1)), skin));
  const screen = label({ lines: [], w: 0.23, h: 0.42, size: 0.1, back: '#3b4a68' });
  screen.mesh.position.set(-0.63, 1.94, 0.215);
  person.add(live(screen.mesh));
  g.add(person);

  // their line to the sea: grows when the visitor helps
  const drop = makeCable([[-3.2, -3.1, 2.4], [-3.15, -1.6, 2.2], [-3.05, -0.2, 1.3], [-2.6, 1, 0.5], [-1.4, 2, 0.4], [-0.43, 2.55, 0.53]], 60, 0.07);
  g.add(live(drop.mesh));

  const board = (lines: string[], size: number) => {
    const l = label({ lines, w: 2.6, h: 1.38, size, row: 0.41, back: '#edc88f' });
    l.mesh.position.set(SIGN.x, SIGN.y, SIGN.z + 0.056);
    l.ctx.fillStyle = 'rgba(138,90,51,.4)'; // the gaps between the planks
    for (const y of [0.475, 0.885]) l.ctx.fillRect(0, y, 2.6, 0.018);
    g.add(live(l.mesh));
    return l.mesh;
  };
  const before = board(sentences(STORY.islandLine, 15), 0.32), after = board([STORY.online], 0.44);
  const hint = label({ lines: [STORY.getOnline], w: 4.2, h: 0.92, size: 0.52, back: COLOR.amber, round: 0.46 });
  hint.mesh.position.set(-0.1, -0.95, 2.4);
  hint.mesh.renderOrder = 4;
  g.add(live(hint.mesh));

  let helped = false, k = 0, said = '';
  const say = (now: string) => {
    if (now === said) return;
    said = now;
    if (now === 'ask') { hint.draw([STORY.getOnline], COLOR.ink, COLOR.amber); screen.draw([], '#fff', '#3b4a68'); }
    if (now === 'wait') hint.draw([STORY.didIt], COLOR.ink, '#ffffff');
    if (now === 'yes') screen.draw([], '#fff', '#8dffc0');
  };
  return {
    group: g, hint: hint.mesh,
    get helped() { return helped; },
    get busy() { return helped && k < 3; },
    help() { if (helped) return false; helped = true; return true; },
    update(dt: number, time: number, on: boolean) {
      if (helped && on) k = CALM ? 4 : k + dt;
      const up = k > 1 && on;
      say(!helped ? 'ask' : up ? 'yes' : k > 0 && on ? 'wait' : 'ask');
      before.visible = !up;
      after.visible = up;
      drop.lit.value = helped && on ? Math.min(1, k) : 0;
      drop.mesh.visible = helped;
      low.visible = !up;
      high.visible = up;
      const hop = up && k < 3 ? Math.abs(Math.sin((k - 1) * Math.PI * 2)) * 0.34 : 0;
      person.position.y = 0.82 + hop;
      person.rotation.z = up || CALM ? 0 : Math.sin(time * 1.3) * 0.05;
      const beat = helped || CALM ? 1 : 1 + Math.sin(time * 3.2) * 0.025;
      hint.mesh.scale.setScalar(beat);
    },
  };
}
