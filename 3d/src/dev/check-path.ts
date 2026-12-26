import { BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, Raycaster, Vector3, type Material } from 'three';
import type { World } from '../world';

const both = new MeshBasicMaterial({ side: DoubleSide });

/** Cuts a big joined mesh into small blocks, so a ray only tests what is near it. */
function blocks(m: Mesh) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position;
  const cells = new Map<string, number[]>(), v = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i + 2 < p.count; i += 3) {
    v.forEach((c, k) => c.fromBufferAttribute(p, i + k).applyMatrix4(m.matrixWorld));
    const id = (['x', 'y', 'z'] as const).map((k) => Math.floor((v[0][k] + v[1][k] + v[2][k]) / 4.5)).join();
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id)!.push(...v.flatMap((c) => c.toArray()));
  }
  return [...cells.values()].map((c) => new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(c, 3)), both));
}

/** Development only. Flies the camera from one moment to another for several
    window shapes, and reports where it touches something or loses the signal. */
export function checkPath(world: World, from: number, to: number) {
  const ray = new Raycaster(), dirs: Vector3[] = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) dirs.push(new Vector3(x, y, z).normalize());
  const part = world.part, pos = part.camera.position, last = new Vector3();
  const solid: Mesh[] = [];
  part.scene.updateMatrixWorld(true);
  part.scene.traverse((o) => { if (o instanceof Mesh && !(o instanceof InstancedMesh) && o.visible && !(o.material as Material).transparent) solid.push(...blocks(o)); });
  const report: Record<string, { touches: string[]; hidden: string[] }> = {};
  for (const aspect of [0.46, 0.507, 0.75, 1, 1.68, 2.2]) {
    part.fit(aspect);
    const touches: string[] = [], hidden: string[] = [];
    part.look(from);
    last.copy(pos);
    for (let t = from; t <= to; t += 0.1) {
      part.look(t);
      const step = pos.clone().sub(last), far = step.length();
      if (far > 1e-4) {
        ray.set(last, step.normalize());
        ray.far = far;
        if (ray.intersectObjects(solid, false).length) touches.push(`${t.toFixed(1)}s through`);
      }
      ray.far = 0.4;
      for (const d of dirs) { ray.set(pos, d); if (ray.intersectObjects(solid, false).length) { touches.push(`${t.toFixed(1)}s close`); break; } }
      const s = part.signalAt(t);
      if (s) {
        const d = s.clone().sub(pos), ndc = s.clone().project(part.camera);
        ray.far = d.length() - 0.4;
        ray.set(pos, d.normalize());
        if (ray.intersectObjects(solid, false).length) hidden.push(`${t.toFixed(1)} behind`);
        else if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) hidden.push(`${t.toFixed(1)} outside`);
      }
      last.copy(pos);
    }
    report[aspect] = { touches, hidden };
  }
  part.fit(world.width / world.height);
  return report;
}
