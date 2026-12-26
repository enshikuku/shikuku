import {
  AdditiveBlending, CatmullRomCurve3, Color, Group, Mesh, MeshStandardMaterial, PointLight, SphereGeometry, Sprite,
  SpriteMaterial, TubeGeometry, Vector3, type Camera,
} from 'three';
import { COLOR } from '../story';
import { glow, paint } from './textures';

/** One run of cable. `lit` is how far along it glows, from 0 to 1. */
export function makeCable(points: [number, number, number][], start?: Vector3) {
  const pts = points.map((p) => new Vector3(...p));
  if (start) pts.unshift(start);
  const curve = new CatmullRomCurve3(pts, false, 'centripetal');
  curve.arcLengthDivisions = 600;
  const lit = { value: 0 };
  const mat = new MeshStandardMaterial({ color: '#5d739b', roughness: 0.62, envMapIntensity: 1.2 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.lit = lit;
    s.uniforms.litColor = { value: new Color(COLOR.amber) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vAlong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = uv.x;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAlong; uniform float lit; uniform vec3 litColor;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float on = smoothstep(lit, lit - .006, vAlong) * step(.0001, lit);
        diffuseColor.rgb = mix(diffuseColor.rgb, litColor * .55, on);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float head = exp(-max(0., lit - vAlong) * 14.);
        float facing = .55 + .45 * abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += litColor * on * facing * (.55 + head * .5);`);
  };
  const mesh = new Mesh(new TubeGeometry(curve, 320, 0.105, 12), mat);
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
export function makeSignal() {
  const g = new Group();
  const map = paint(512, 256, (c) => {
    c.fillStyle = COLOR.amber;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = COLOR.ink;
    c.font = '800 88px Bric,"Trebuchet MS",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', 128, 134);
  });
  const bead = new Mesh(
    new SphereGeometry(0.25, 32, 20),
    new MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.5, roughness: 0.25 }),
  );
  const halo = new Sprite(new SpriteMaterial({ map: glow(COLOR.amber), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.3 }));
  const light = new PointLight('#ffae3a', 0, 9, 1.4);
  g.add(bead, halo, light);
  const p = new Vector3();
  return {
    group: g,
    position: p,
    place(at: Vector3, visible: boolean, time: number, camera: Camera) {
      p.copy(at);
      g.position.copy(at);
      g.position.y += 0.11; // it rides on the cable, so it never sinks into a shelf
      bead.visible = halo.visible = visible;
      bead.quaternion.copy(camera.quaternion);
      const beat = 1 + Math.sin(time * 5) * 0.05;
      halo.scale.setScalar(1.75 * beat);
      light.intensity = visible ? 10 * beat : 0;
    },
  };
}
