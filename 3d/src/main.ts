import { Mesh, NeutralToneMapping, PCFShadowMap, WebGLRenderer, type MeshStandardMaterial } from 'three';
import { makeScene1, SHOTS, TIME } from './scenes/scene1';
import { CameraPath } from './shared/camera';
import { reflections } from './shared/materials';
import { Quality } from './shared/quality';
import { Trip } from './trip';
import { makeUi } from './ui';

/** The 2D page tells the same story without 3D. */
const openLight = () => location.replace(new URL('../index.html', location.href));

async function run() {
  // the fonts are painted onto the objects, so they must be there first
  await Promise.all(['700 40px Bric', '800 40px Bric', '40px VT'].map((f) => document.fonts.load(f)));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
  const renderer = new WebGLRenderer({ canvas, antialias: !(import.meta.env.DEV && location.search === '?noaa'), powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow moves

  const quality: Quality = new Quality(renderer, () => scene1.shadowLights, resize);
  const scene1 = makeScene1(quality.shadowSize, calm);
  const { scene } = scene1;
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.5;
  const path = new CameraPath(SHOTS, -6.7);
  const { camera } = path;

  const ui = makeUi(scene1, calm);
  const trip: Trip = new Trip(
    TIME.end, calm, [0, 4.4, 8.6, 13, TIME.end],
    (t) => t < TIME.on - 0.5 || t > TIME.on || scene1.router.done, // wait until the line can be read
    ui.cut, () => ui.changed(),
  );

  function resize() {
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(innerWidth, innerHeight, false);
    path.fit(innerWidth / innerHeight);
    scene1.arrange(camera.aspect);
    renderer.shadowMap.needsUpdate = true;
  }
  resize();
  addEventListener('resize', resize);

  // upload everything before the first frame, so the trip has no hiccups
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const { map, emissiveMap } = o.material as MeshStandardMaterial;
    for (const t of [map, emissiveMap]) if (t) renderer.initTexture(t);
  });
  path.at(0);
  await renderer.compileAsync(scene, camera);
  const culled: Mesh[] = [];
  scene.traverse((o) => { if (o instanceof Mesh && o.frustumCulled) culled.push(o); });
  for (const o of culled) o.frustumCulled = false;
  renderer.render(scene, camera);
  for (const o of culled) o.frustumCulled = true;

  let fps: ((ms: number, info: string) => void) | undefined;
  if (import.meta.env.DEV) {
    const [{ fpsCounter }, { checkPath }] = await Promise.all([import('./shared/fps'), import('./dev/check-path')]);
    fps = fpsCounter();
    Object.assign(window, { dev: { camera, renderer, scene, trip, scene1, check: () => checkPath(scene, path, TIME.end, scene1.signalAt) } });
  }

  let last = performance.now();
  function frame(now: number) {
    const ms = now - last, dt = Math.min(0.1, ms / 1000);
    last = now;
    trip.update(dt);
    path.at(trip.t);
    scene1.update(trip.t, now / 1000, dt, ui.power, camera);
    ui.update(trip.t, camera);
    renderer.render(scene, camera);
    quality.frame(ms);
    fps?.(ms, quality.label);
  }
  // draw only while the tab can be seen
  const visible = () => { last = performance.now(); renderer.setAnimationLoop(document.hidden ? null : frame); };
  document.addEventListener('visibilitychange', visible);
  visible();
  ui.attach(trip);
  ui.reveal();

  let lost = 0;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = window.setTimeout(openLight, 3000); });
  canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lost); renderer.shadowMap.needsUpdate = true; });
}

run().catch((e) => {
  console.error(e);
  openLight();
});
