import {
  AdditiveBlending, CatmullRomCurve3, Color, Group, Mesh, MeshBasicMaterial, PointLight, SphereGeometry, Sprite,
  SpriteMaterial, TubeGeometry, Vector3, type Camera,
} from 'three';
import { COLOR } from '../story';
import { PHONE } from './device';
import { BRIC } from './label';
import { finish } from './materials';
import { glow, paint } from './textures';

export type Point = [number, number, number];

/** One run of cable. `lit` is how far along it glows, from 0 to 1. */
export function makeCable(points: Point[], steps = 160, radius = 0.105) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal');
  curve.arcLengthDivisions = 400;
  const lit = { value: 0 };
  const mat = finish('#5d739b');
  delete mat.userData.finish; // it has its own shader, so it is never joined
  mat.onBeforeCompile = (s) => {
    s.uniforms.lit = lit;
    s.uniforms.litColor = { value: new Color(COLOR.amber) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vAlong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = uv.x;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAlong; uniform float lit; uniform vec3 litColor;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float on = smoothstep(lit, lit - .004, vAlong) * step(.0001, lit);
        diffuseColor.rgb = mix(diffuseColor.rgb, litColor * .55, on);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float head = exp(-max(0., lit - vAlong) * 14.);
        float facing = .55 + .45 * abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += litColor * on * facing * (.55 + head * .5);`);
  };
  mat.customProgramCacheKey = () => 'cable';
  const mesh = new Mesh(new TubeGeometry(curve, PHONE ? Math.round(steps * 0.7) : steps, radius, PHONE ? 8 : 12), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  return {
    curve, mesh, lit,
    /** How far along the cable the first point is where `test` holds. */
    where(test: (p: Vector3) => boolean) {
      const p = new Vector3();
      for (let u = 0; u <= 1; u += 0.002) if (test(curve.getPointAt(u, p))) return u;
      return 1;
    },
  };
}
export type Cable = ReturnType<typeof makeCable>;

/** The question itself: an amber bead that runs along the cable and lights
    what it passes. */
export function makeSignal(mark = '?') {
  const g = new Group();
  const map = paint(256, 128, (c) => {
    c.fillStyle = COLOR.amber;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = COLOR.ink;
    c.font = `800 46px ${BRIC}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(mark, 64, 67);
  });
  const bead = new Mesh(new SphereGeometry(0.27, 24, 16), new MeshBasicMaterial({ map, toneMapped: false }));
  const halo = new Sprite(new SpriteMaterial({ map: glow(COLOR.amber), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.42 }));
  g.add(bead, halo);
  const light = PHONE ? null : new PointLight('#ffae3a', 0, 9, 1.4);
  if (light) g.add(light);
  const p = new Vector3();
  return {
    group: g,
    position: p,
    place(at: Vector3, visible: boolean, time: number, camera: Camera, lift = 0.11) {
      p.copy(at);
      g.position.copy(at);
      g.position.y += lift; // it rides on the cable, so it never sinks into a shelf
      bead.visible = halo.visible = visible;
      bead.quaternion.copy(camera.quaternion);
      const beat = 1 + Math.sin(time * 5) * 0.05;
      halo.scale.setScalar(2 * beat);
      if (light) light.intensity = visible ? 11 * beat : 0;
    },
  };
}

/** Several runs of cable with devices between them, and where the signal is
    on them at each moment: 0 to 1 on the first run, 1 to 2 on the second. */
export function makeLine(runs: Cable[], journey: (t: number) => number, mark = '?', lift = 0.11) {
  const g = new Group(), signal = makeSignal(mark), p = new Vector3();
  g.add(...runs.map((r) => r.mesh), signal.group);
  const split = (s: number) => { const i = Math.min(runs.length - 1, Math.max(0, Math.ceil(s) - 1)); return [i, Math.min(1, Math.max(0, s - i))]; };
  const hidden = (s: number) => s < 0.004 || s > runs.length - 0.004 || (s % 1 < 0.012 || s % 1 > 0.988);
  return {
    group: g, signal,
    at(t: number) { const s = journey(t), [i, u] = split(s); return hidden(s) ? null : runs[i].curve.getPointAt(u, p).clone(); },
    /** Returns how far the signal has come. */
    update(t: number, on: boolean, time: number, camera: Camera, lit = on) {
      const s = journey(t), [i, u] = split(s);
      runs.forEach((r, k) => { r.lit.value = lit ? Math.min(1, Math.max(0, s - k)) : 0; });
      signal.place(runs[i].curve.getPointAt(u, p), on && !hidden(s), time, camera, lift);
      return s;
    },
  };
}
