import './style.css';
import { journal, rush, rushed } from './shared/cue';
import { CALM } from './shared/device';
import { PX, Trip } from './trip';
import { makeUi } from './ui';
import { END, STOPS, World } from './world';

type Early = { light: () => void; asked: boolean; typed: boolean; taken: boolean };
const early = (window as unknown as { early: Early }).early; // see index.html
early.taken = true;

async function run() {
  // the fonts are painted onto the objects, so they must be there first
  await Promise.all(['700 40px Bric', '800 40px Bric', '40px VT'].map((f) => document.fonts.load(f)));
  const canvas = document.querySelector<HTMLCanvasElement>('#view')!, root = document.documentElement;
  const world = new World(canvas, early.light);
  const ui = makeUi(world);
  const trip: Trip = new Trip(END, STOPS, world.isReady, ui.cut, () => ui.start());
  ui.attach(trip);
  addEventListener('resize', () => world.resize());
  await world.load('room');

  if (import.meta.env.DEV) {
    const { checkPath } = await import('./dev/check-path');
    Object.assign(window, {
      dev: {
        journal, basic: (await import('three')).MeshBasicMaterial,
        renderer: world.renderer, world, trip, part: () => world.part, cam: () => world.part.camera, END, STOPS,
        go: (t: number) => {
          trip.stop(); scrollTo(0, t * PX); trip.t = t;
          const w = world.where(t); // let typing and printing finish at once
          return world.load(w.id).then(() => { world.draw(t, 0, 0, ui.power); for (let i = 0; i < 130; i++) world.part.update({ t: w.t, time: i / 10, dt: 0.1, on: ui.power }); });
        },
        check: (from: number, to: number) => checkPath(world, from, to),
      },
    });
  }

  let last = performance.now(), shown = CALM ? 1 : 0, solid = -1, slow = 0;
  const wait = document.getElementById('wait')!;
  function frame(now: number) {
    const ms = now - last, dt = Math.min(0.1, ms / 1000);
    last = now;
    const was = trip.t;
    trip.update(dt);
    rush(Math.abs(trip.t - was) > dt * (rushed() ? 3 : 5.5)); // it ends slower than it begins, so it cannot flicker
    const d = world.draw(trip.t, now / 1000, dt, ui.power);
    // the picture fades in over the search page, and through a colour between sets
    shown = Math.min(1, shown + dt / 0.6);
    const see = d ? shown * (1 - d.veil) : 0;
    if (Math.abs(see - solid) > 0.004 || (see !== solid && (see === 0 || see === 1))) canvas.style.opacity = String((solid = see));
    const w = world.where(trip.t);
    const color = see < 1 && shown === 1 ? w.color || ui.color : ui.color;
    if (root.style.backgroundColor !== color) root.style.backgroundColor = color;
    slow = d ? 0 : slow + dt;
    wait.hidden = slow < 0.4;
    ui.update(d ? d.part : null, w.t, world.part.camera, d ? d.veil : 1);
    ui.hear(w.id, d ? d.part : null, d ? d.veil : 1);
    if (trip.t > 41 || trip.state === 'end') ui.loadPhoto();
    if (shown === 1 && root.classList.contains('flat')) {
      root.classList.remove('flat');
      setTimeout(ui.loadSound, 300);
    }
    if (d) world.quality.frame(ms);
  }
  // draw only while the tab can be seen
  const visible = () => { last = performance.now(); world.renderer.setAnimationLoop(document.hidden ? null : frame); };
  document.addEventListener('visibilitychange', visible);
  visible();
  if (early.typed || early.asked) ui.adopt(early);
  else setTimeout(() => ui.typeItself(), 700);

  let lost = 0;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = window.setTimeout(early.light, 3000); });
  canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lost); world.renderer.shadowMap.needsUpdate = true; });
}

run().catch((e) => {
  console.error(e);
  early.light();
});
