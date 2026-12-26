import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

/** A stop on the camera's path. The camera looks at `look` from the direction
    `dir`, far enough away that a w by h area fits the window. `tall` changes
    the framing on upright phones. */
export type Shot = {
  t: number;
  look: [number, number, number];
  dir: [number, number, number];
  w: number;
  h: number;
  tall?: Partial<Pick<Shot, 'look' | 'dir' | 'w' | 'h'>>;
  /** The least height to show in windows narrower than UPRIGHT. */
  upright?: number;
};

/** Below this width to height, the clock hangs over the monitor (index.html uses it too). */
export const UPRIGHT = 1.22;

/** Smooth curve through values that never overshoots them (monotone cubic). */
export function smooth(ts: number[], vs: number[]) {
  const n = ts.length;
  const h: number[] = [], d: number[] = [], m = new Array<number>(n).fill(0);
  for (let i = 0; i < n - 1; i++) {
    h[i] = ts[i + 1] - ts[i];
    d[i] = (vs[i + 1] - vs[i]) / h[i];
  }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1];
    m[i] = (a + b) / (a / d[i - 1] + b / d[i]);
  }
  return (t: number) => {
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0;
    while (t > ts[i + 1]) i++;
    const x = (t - ts[i]) / h[i], x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * vs[i] + (x3 - 2 * x2 + x) * h[i] * m[i]
      + (3 * x2 - 2 * x3) * vs[i + 1] + (x3 - x2) * h[i] * m[i + 1];
  };
}

export class CameraPath {
  camera = new PerspectiveCamera(32, 1, 0.1, 90);
  private tracks: ((t: number) => number)[] = [];
  private look = new Vector3();

  constructor(readonly shots: Shot[], private nearestZ = -1e9, fov = 32) { this.camera.fov = fov; }

  /** Works out every stop again for this window shape. */
  fit(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    const half = Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    const tallness = 1 - MathUtils.smoothstep(aspect, 0.6, 1.3);
    const mix = (a: number, b = a) => MathUtils.lerp(a, b, tallness);
    const rows = this.shots.map((s) => {
      const look = new Vector3(...s.look.map((v, i) => mix(v, s.tall?.look?.[i])) as [number, number, number]);
      const dir = new Vector3(...s.dir.map((v, i) => mix(v, s.tall?.dir?.[i])) as [number, number, number]).normalize();
      const far = Math.max(Math.max(mix(s.h, s.tall?.h), aspect < UPRIGHT ? s.upright ?? 0 : 0) / 2 / half, mix(s.w, s.tall?.w) / 2 / (half * aspect));
      const pos = look.clone().addScaledVector(dir, far);
      pos.z = Math.max(pos.z, this.nearestZ);
      return [...pos.toArray(), ...look.toArray()];
    });
    const ts = this.shots.map((s) => s.t);
    this.tracks = [0, 1, 2, 3, 4, 5].map((k) => smooth(ts, rows.map((r) => r[k])));
  }

  at(t: number) {
    const [x, y, z, a, b, c] = this.tracks.map((f) => f(t));
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.look.set(a, b, c));
    this.camera.updateMatrixWorld();
  }
}
