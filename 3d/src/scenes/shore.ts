import {
  Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, Shape, SphereGeometry,
  ExtrudeGeometry, ConeGeometry, type Texture,
} from 'three';
import type { Part } from '../part';
import { makeCable, makeLine } from '../shared/cable';
import { CameraPath, smooth, type Shot } from '../shared/camera';
import { CALM, PHONE } from '../shared/device';
import { finish } from '../shared/materials';
import { add, bake, live, rbox } from '../shared/shapes';
import { backdrop } from '../shared/sky';
import { paint, pool, random } from '../shared/textures';

export const SHORE_END = 6.4;
const SEA = -2.6, SUN = 11.5;

const SHOTS: Shot[] = [
  { t: 0, look: [-6.2, 0.3, 0], dir: [0.1, 0.12, 1], w: 5, h: 3.6, tall: { w: 3.4 } },
  { t: 1.3, look: [-4.8, -0.5, 0], dir: [0.12, 0.13, 1], w: 9, h: 7, tall: { w: 6 } },
  { t: 2.9, look: [0.6, -1.7, 0], dir: [0.06, 0.1, 1], w: 9.5, h: 7.6, tall: { w: 6.2 } },
  { t: 4.6, look: [6.4, -1.4, 0], dir: [-0.02, 0.09, 1], w: 9.5, h: 7.6, tall: { look: [7.4, -1.2, 0], w: 6 } },
  { t: SHORE_END, look: [11.4, -6.4, 0], dir: [0.05, 0.02, 1], w: 4, h: 3.4, tall: { w: 3 } },
];

/** A slice of the world at sunset: our house on the cliff, the cable through
    the earth, and the sea. There are no words here. */
export function makeShore(env: Texture | null): Part {
  const scene = new Scene(), g = new Group();
  scene.background = new Color('#25375f');
  scene.environment = env;
  scene.environmentIntensity = 0.5;

  const sky = backdrop([[0, '#1d2d55'], [0.32, '#4a5f94'], [0.5, '#c58d80'], [0.6, '#f0b27c'], [1, '#e8a878']], 150, 60);
  sky.position.set(4, 1, -34);
  const sun = new Mesh(new PlaneGeometry(26, 26), new MeshBasicMaterial({ map: paint(256, 256, (c) => { pool(c, 128, 128, 126, 126, '255,205,130', 0.8); c.fillStyle = '#ffe6ad'; c.beginPath(); c.arc(128, 128, 22, 0, 7); c.fill(); }), transparent: true, depthWrite: false, toneMapped: false }));
  sun.position.set(SUN, 0.2, -33);
  sun.renderOrder = 2;
  scene.add(sky, sun);

  // the cut through the cliff
  const s = new Shape();
  s.moveTo(-30, 0);
  s.lineTo(-1.2, 0);
  s.bezierCurveTo(-0.4, -0.9, -1.3, -2, -0.7, -3);
  s.bezierCurveTo(0, -4.4, 0.6, -5, 1.4, -6.4);
  s.lineTo(5, -9.6); s.lineTo(5, -16); s.lineTo(-30, -16);
  const earth = new ExtrudeGeometry(s, { depth: 7, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 });
  add(g, earth, finish('#94603f', 'matte'), 0, 0, -7);
  const turf = new Shape();
  turf.moveTo(-30, 0.12);
  turf.lineTo(-1, 0.12);
  turf.bezierCurveTo(-0.72, -0.1, -0.9, -0.42, -1.3, -0.4);
  for (let x = -1.9; x > -30; x -= 1.4) turf.quadraticCurveTo(x + 0.6, -0.85 + (Math.round(x * 7) % 3) * 0.12, x - 0.1, -0.36);
  turf.lineTo(-30, -0.4);
  add(g, new ExtrudeGeometry(turf, { depth: 7.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 6 }), finish('#58a869', 'matte'), 0, 0.04, -7.1);
  const r = random(5);
  for (let i = 0; i < 18; i++) {
    const y = -1.6 - r() * 6, x = -12 + r() * (10.5 - (y > -4 ? 0.8 : 0)), k = 0.16 + r() * 0.26;
    if (Math.abs(x + 4.4) < 1.6 && y > -4) continue; // the cable runs here
    add(g, new SphereGeometry(1, 14, 10).scale(k * 1.4, k, 0.14), finish(['#7b4d31', '#b08463', '#8b8f9c'][i % 3], 'matte'), x, y, 0.1, false);
  }

  // the house the question came from, with its light still on
  const house = new Group();
  house.position.set(-7.4, 0.14, -2.2);
  add(house, rbox(3.2, 2.1, 2.6, 0.12, 3), finish('#f3dfc0'), 0, 1.05, 0);
  add(house, new ConeGeometry(2.75, 1.5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.84), finish('#c9584c', 'matte'), 0, 2.84, 0);
  add(house, rbox(0.7, 1.35, 0.12, 0.05, 2), finish('#33466c'), -0.8, 0.7, 1.3);
  add(house, rbox(1.05, 0.9, 0.12, 0.05, 2), finish('#ffffff'), 0.62, 1.15, 1.29);
  add(house, rbox(0.86, 0.72, 0.1, 0.03, 1), finish('#ffc774', 'lit'), 0.62, 1.15, 1.33, false, false);
  add(house, rbox(0.06, 0.74, 0.14, 0.02, 1), finish('#ffffff'), 0.62, 1.15, 1.34, false);
  add(house, rbox(0.4, 0.9, 0.4, 0.05, 2), finish('#a8483e', 'matte'), 0.85, 3.05, -0.1);
  g.add(house);
  for (const [x, z, k] of [[-10.6, -3.6, 1.25], [-4.2, -4.2, 1], [-2.6, -5.4, 0.8]]) {
    add(g, rbox(0.24 * k, 1 * k, 0.24 * k, 0.08, 2), finish('#7a4f2e', 'matte'), x, 0.5 * k, z);
    add(g, new SphereGeometry(0.95 * k, 16, 12), finish('#3f9d6b', 'matte'), x, 1.65 * k, z);
    add(g, new SphereGeometry(0.62 * k, 14, 10), finish('#4fb27d', 'matte'), x + 0.5 * k, 2.3 * k, z + 0.2);
  }
  // clouds
  const cloud = live(new Group());
  for (const [x, y, k] of [[-1.5, 0, 0.8], [0, 0.35, 1.15], [1.45, 0.05, 0.85], [0.2, -0.3, 0.9]]) add(cloud, new SphereGeometry(k, 16, 12).scale(1.2, 0.8, 0.7), finish('#ffe2cc', 'matte'), x, y, 0, false, false);
  bake(cloud);
  cloud.position.set(6, 4.3, -16);
  g.add(cloud);
  bake(g);

  // water: a surface with soft waves, cut off in line with the cliff
  const wave = `float wave(float x,float z,float t){ return sin(x*.9+t*1.3)*.07+sin(x*2.1-t*1.7+z)*.035+sin(z*1.4+t)*.03; }`;
  const clock = { value: 0 };
  const top = new Mesh(new PlaneGeometry(60, 34, PHONE ? 60 : 160, 14).rotateX(-Math.PI / 2), finish('#3a9fc0', 'gloss'));
  const mat = top.material as MeshBasicMaterial;
  delete mat.userData.finish;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.clock = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float clock; ${wave}`)
      .replace('#include <beginnormal_vertex>', `vec3 wp=position+vec3(27.,0.,-17.05); float e=.1;
        vec3 objectNormal=normalize(vec3(wave(wp.x-e,wp.z,clock)-wave(wp.x+e,wp.z,clock),e*2.,wave(wp.x,wp.z-e,clock)-wave(wp.x,wp.z+e,clock)));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.y+=wave(position.x+27.,position.z-17.05,clock);');
  };
  mat.customProgramCacheKey = () => 'water';
  top.position.set(27, SEA, -17.05);
  const front = new Mesh(new PlaneGeometry(60, 14, PHONE ? 60 : 160, 1), new MeshBasicMaterial({
    map: paint(8, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#46b0cd'); gr.addColorStop(0.45, '#1f7199'); gr.addColorStop(1, '#0d3f63'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }),
    toneMapped: false,
  }));
  const fm = front.material as MeshBasicMaterial;
  fm.onBeforeCompile = (sh) => {
    sh.uniforms.clock = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float clock; ${wave}`)
      .replace('#include <begin_vertex>', 'vec3 transformed=position; if(position.y>0.) transformed.y+=wave(position.x+27.,-.05,clock);');
  };
  fm.customProgramCacheKey = () => 'waterfront';
  front.position.set(27, SEA - 7, -0.05);
  // the sun's path on the water
  const shine = new Mesh(new PlaneGeometry(7, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({
    map: paint(128, 512, (c, w, h) => {
      const q = random(9);
      for (let i = 0; i < 150; i++) {
        const y = (i / 150) * h, wide = (0.12 + 0.3 * (y / h)) * w * (0.5 + q());
        c.fillStyle = `rgba(255,214,150,${(0.25 + q() * 0.5) * (1 - 0.55 * (y / h))})`;
        c.beginPath();
        c.ellipse(w / 2 + (q() - 0.5) * wide * 0.7, y, wide / 2, 1.2 + (y / h) * 2.6, 0, 0, 7);
        c.fill();
      }
    }), transparent: true, depthWrite: false, toneMapped: false,
  }));
  shine.position.set(SUN - 2, SEA + 0.17, -17.2);
  shine.rotation.y = -0.1;
  scene.add(g, top, front, shine);

  const run = makeCable([
    [-6.6, 0.55, -0.7], [-6.1, 0.4, -0.1], [-5.5, 0.32, 0.2], [-5, 0.05, 0.42], [-4.7, -0.9, 0.42], [-4.4, -2.1, 0.32], [-3.6, -3.2, 0.32], [-2.3, -3.9, 0.35], [-0.7, -4.5, 0.4], [0.9, -4.6, 0.5],
    [3, -4.35, 0.6], [5.2, -4.25, 0.6], [7.6, -4.4, 0.6], [10, -5.4, 0.4], [12, -7, 0.2], [14, -9.4, 0], [15, -11, 0],
  ], 220);
  const line = makeLine([run], smooth([0, 0.3, 2.6, 4.6, SHORE_END], [0.012, 0.02, run.where((p) => p.x > -0.7), run.where((p) => p.x > 6.6), run.where((p) => p.x > 12.4)]));
  scene.add(line.group);

  scene.add(new HemisphereLight('#c8d3f5', '#b27c5c', PHONE ? 2 : 1.35));
  const key = new DirectionalLight('#ffd0a0', PHONE ? 2 : 2.1);
  key.position.set(14, 12, 13);
  key.castShadow = true;
  const c = key.shadow.camera;
  c.left = -20; c.right = 18; c.top = 12; c.bottom = -14; c.near = 1; c.far = 50;
  key.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  scene.add(key);

  const path = new CameraPath(SHOTS);
  return {
    scene, camera: path.camera, shadow: key,
    fit(a) { path.fit(a); },
    look(t) { path.at(t); },
    signalAt: (t) => line.at(t),
    update({ t, time, on }) {
      clock.value = CALM ? 0 : time;
      cloud.position.x = 6 + (CALM ? 0 : Math.sin(time * 0.12) * 1.6);
      line.update(t, on, time, path.camera);
      shine.scale.x = CALM ? 1 : 1 + Math.sin(time * 1.1) * 0.06;
    },
    hot: [], act: {},
  };
}
