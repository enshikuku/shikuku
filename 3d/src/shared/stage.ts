import { Frustum, Matrix4, Box3, Vector3, type Camera } from 'three';
import { hush, rushed } from './cue';

type Three = [number, number, number];
const frustum = new Frustum(), m = new Matrix4(), v = new Vector3();

/** One stop of the trip. It goes live when the signal has reached it, it is
    well inside the picture and the visitor is not rushing past. It stays live
    until it has fully left the screen, in either direction, so every visit
    starts from the beginning and small scrolls restart nothing. */
export function makeStage(who: string, middle: Three, size: Three, far = 1e9) {
  const centre = new Vector3(...middle), box = new Box3().setFromCenterAndSize(centre, new Vector3(...size));
  let live = false;
  return {
    get live() { return live; },
    leave() { if (live) hush(who); live = false; },
    update(camera: Camera, reached: boolean) {
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (!frustum.intersectsBox(box) || camera.position.distanceTo(centre) > far) this.leave();
      else if (!live && reached && !rushed()) {
        v.copy(centre).project(camera);
        live = v.z < 1 && Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8;
      }
      return live;
    },
  };
}
export type Stage = ReturnType<typeof makeStage>;
