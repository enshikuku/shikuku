import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, WebGLRenderer } from 'three';
import { makeScene1 } from './scenes/scene1';
import { reflections } from './shared/materials';
import { Quality } from './shared/quality';
import { fpsCounter } from './shared/fps';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const camera = new PerspectiveCamera(32, 1, 0.1, 90);
const quality = new Quality(renderer, () => scene1.shadowLights, resize);
const scene1 = makeScene1(quality.shadowSize);
scene1.scene.environment = reflections(renderer);
scene1.scene.environmentIntensity = 0.45;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
function resize() {
  renderer.setPixelRatio(quality.pixelRatio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);
camera.position.set(0, 4.6, 14);
camera.lookAt(0, 2.2, 0);
const fps = import.meta.env.DEV ? fpsCounter() : undefined;
if (import.meta.env.DEV) Object.assign(window, { dev: { camera, renderer, scene: scene1.scene } });
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const ms = now - last;
  last = now;
  scene1.update(now / 1000, ms / 1000);
  renderer.render(scene1.scene, camera);
  quality.frame(ms);
  fps?.(ms, quality.label);
});
