import {
  BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, type Material, type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PHONE } from './device';
import { joined, type Finish } from './materials';

export const rbox = (w: number, h: number, d: number, r = 0.08, seg = 3) =>
  new RoundedBoxGeometry(w, h, d, PHONE ? Math.min(2, seg) : seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

const flat = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g);
/** Joins parts that share one material. */
export const merge = (...parts: BufferGeometry[]) => mergeGeometries(parts.map(flat));

export function add<T extends BufferGeometry>(
  parent: Object3D, geo: T, mat: Material, x = 0, y = 0, z = 0, cast = true, receive = true,
) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  // phones: only wood, walls and other dull surfaces look shadows up
  m.receiveShadow = receive && (!PHONE || mat.userData.finish === 'matte' || !!(mat as MeshBasicMaterial).map);
  parent.add(m);
  return m;
}

/** Moving things are left out of `bake`. */
export function live<T extends Object3D>(o: T) {
  o.userData.live = true;
  return o;
}

/** Joins everything that stands still under `root`, colour included, so a
    whole object costs one or two draw calls instead of twenty. */
export function bake(root: Object3D) {
  root.updateMatrixWorld(true);
  const back = new Matrix4().copy(root.matrixWorld).invert(), at = new Matrix4();
  const sets = new Map<string, { mat: Material; cast: boolean; receive: boolean; parts: BufferGeometry[]; old: Mesh[] }>();
  const visit = (o: Object3D) => {
    if (o.userData.live && o !== root) return;
    for (const c of [...o.children]) visit(c);
    if (!(o instanceof Mesh) || o.type !== 'Mesh' || o === root) return;
    const mat = o.material as MeshBasicMaterial, how = mat.userData.finish as Finish | undefined;
    if (!how || o.children.length) return;
    const plain = !mat.map;
    const key = `${plain ? how : mat.uuid}|${o.castShadow}|${o.receiveShadow}`;
    const g = flat(o.geometry).clone().applyMatrix4(at.multiplyMatrices(back, o.matrixWorld));
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', plain ? 'color' : 'uv'].includes(n)) g.deleteAttribute(n);
    if (plain) {
      const n = g.getAttribute('position').count, had = g.getAttribute('color'), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        col[i * 3] = mat.color.r * (had ? had.getX(i) : 1);
        col[i * 3 + 1] = mat.color.g * (had ? had.getY(i) : 1);
        col[i * 3 + 2] = mat.color.b * (had ? had.getZ(i) : 1);
      }
      g.setAttribute('color', new BufferAttribute(col, 3));
    }
    if (!sets.has(key)) sets.set(key, { mat: plain ? joined(how) : mat, cast: o.castShadow, receive: o.receiveShadow, parts: [], old: [] });
    const s = sets.get(key)!;
    s.parts.push(g);
    s.old.push(o);
  };
  visit(root);
  for (const s of sets.values()) {
    for (const o of s.old) { o.removeFromParent(); o.geometry.dispose(); }
    add(root, mergeGeometries(s.parts), s.mat, 0, 0, 0, s.cast, s.receive).receiveShadow = s.receive;
  }
  return root;
}
