import { Raycaster, Vector3, type Mesh, type Scene } from 'three';
import type { CameraPath } from '../shared/camera';

/** Development only. Flies the camera along its whole path for several window
    shapes and reports every place where it touches an object or loses sight of
    the signal. */
export function checkPath(scene: Scene, path: CameraPath, end: number, signalAt: (t: number) => Vector3 | null) {
  const solid: Mesh[] = [];
  scene.traverse((o) => { if ((o as Mesh).isMesh && !(o as Mesh & { material: { transparent?: boolean } }).material.transparent) solid.push(o as Mesh); });
  const ray = new Raycaster(), dirs: Vector3[] = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) dirs.push(new Vector3(x, y, z).normalize());
  const report: Record<string, { touches: string[]; hidden: string[] }> = {};
  for (const aspect of [0.46, 0.507, 0.75, 1, 1.33, 1.68, 2.2]) {
    path.fit(aspect);
    const touches: string[] = [], hidden: string[] = [];
    const last = new Vector3(), pos = path.camera.position;
    path.at(0);
    last.copy(pos);
    for (let t = 0; t <= end; t += 0.05) {
      path.at(t);
      const step = pos.clone().sub(last), far = step.length();
      if (far > 1e-4) {
        ray.set(last, step.normalize());
        ray.far = far;
        if (ray.intersectObjects(solid, false).length) touches.push(`${t.toFixed(1)}s through`);
      }
      ray.far = 0.45;
      for (const d of dirs) { ray.set(pos, d); if (ray.intersectObjects(solid, false).length) { touches.push(`${t.toFixed(1)}s close`); break; } }
      const s = signalAt(t);
      if (s) {
        const d = s.clone().sub(pos);
        ray.far = d.length() - 0.35;
        ray.set(pos, d.normalize());
        const ndc = s.clone().project(path.camera);
        if (ray.intersectObjects(solid, false).length) hidden.push(`${t.toFixed(1)} behind`);
        else if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) hidden.push(`${t.toFixed(1)} outside`);
      }
      last.copy(pos);
    }
    report[aspect] = { touches, hidden };
  }
  path.fit(innerWidth / innerHeight);
  return report;
}
