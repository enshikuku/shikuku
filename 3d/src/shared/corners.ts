import { Box3, Vector3, type Object3D } from 'three';

/** The front corners of an object, in the world. */
export function corners(o: Object3D) {
  o.updateWorldMatrix(true, true);
  const b = new Box3().setFromObject(o);
  return [[b.min.x, b.min.y], [b.max.x, b.min.y], [b.min.x, b.max.y], [b.max.x, b.max.y]].map(([x, y]) => new Vector3(x, y, b.max.z));
}
