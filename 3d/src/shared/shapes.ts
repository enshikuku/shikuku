import { BufferGeometry, Mesh, type Material, type Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const rbox = (w: number, h: number, d: number, r = 0.08, seg = 3) =>
  new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Joins parts that share one material, so they cost a single draw call. */
export const merge = (...parts: BufferGeometry[]) =>
  mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

export function add<T extends BufferGeometry>(
  parent: Object3D, geo: T, mat: Material, x = 0, y = 0, z = 0, cast = true, receive = true,
) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}
