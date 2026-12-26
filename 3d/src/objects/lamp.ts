import {
  BackSide, BufferAttribute, CylinderGeometry, Group, LatheGeometry, MeshBasicMaterial, Quaternion, SphereGeometry, SpotLight, Vector2, Vector3,
} from 'three';
import { ground, type Materials } from '../shared/materials';
import { add, merge } from '../shared/shapes';

export function makeLamp(m: Materials, shadowSize: number) {
  const g = new Group();
  g.position.set(-5.7, 0, -0.9);
  const lathe = (pts: number[][], n = 40) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), n);
  add(g, lathe([[0, 0.26], [0.75, 0.24], [0.98, 0.17], [1.05, 0.08], [1.04, 0], [0, 0]].reverse()), m.teal);
  ground(g, 0, 0, 0, 2.9, 2.9, 0.75);

  const foot = new Vector3(0, 0.2, 0), elbow = new Vector3(-0.95, 3.1, -0.35), neck = new Vector3(0.95, 5.35, 0.35);
  const rod = (a: Vector3, b: Vector3, off: number) => {
    const d = b.clone().sub(a), l = d.length();
    return new CylinderGeometry(0.065, 0.065, l, 12)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()))
      .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 + off);
  };
  add(g, merge(rod(foot, elbow, 0.1), rod(foot, elbow, -0.1), rod(elbow, neck, 0.1), rod(elbow, neck, -0.1)), m.brass);
  const joint = (p: Vector3) => new CylinderGeometry(0.2, 0.2, 0.42, 20).rotateX(Math.PI / 2).translate(p.x, p.y, p.z);
  add(g, merge(joint(elbow), joint(neck), new CylinderGeometry(0.22, 0.3, 0.3, 20).translate(0, 0.33, 0)), m.teal);

  const head = new Group();
  head.position.copy(neck);
  head.rotation.set(-0.22, 0, 0.42);
  g.add(head);
  const profile = [[0, 0.32], [0.24, 0.3], [0.36, 0.18], [0.42, -0.1], [0.66, -0.5], [1.02, -0.95], [1.12, -1.18]];
  const shade = add(head, lathe(profile.slice().reverse()), m.teal);
  shade.castShadow = false; // the light sits inside it
  const inside = lathe(profile.map(([x, y]) => [x * 0.965, y - 0.02]).reverse());
  const p = inside.getAttribute('position'), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.exp(-(((p.getY(i) + 0.62) / 0.42) ** 2)); // brightest around the bulb
    col.set([1, 0.66 + k * 0.28, 0.34 + k * 0.42], i * 3);
  }
  inside.setAttribute('color', new BufferAttribute(col, 3));
  add(head, inside, new MeshBasicMaterial({ vertexColors: true, side: BackSide }), 0, 0, 0, false, false);
  add(head, new SphereGeometry(0.34, 20, 16), new MeshBasicMaterial({ color: '#fff3d6', toneMapped: false }), 0, -0.72, 0, false, false);

  const light = new SpotLight('#ffcd96', 58, 30, 1.0, 0.8, 1);
  light.position.set(0, -0.8, 0);
  light.target.position.set(0, -4, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(shadowSize / 2, shadowSize / 2);
  light.shadow.camera.near = 0.6;
  light.shadow.camera.far = 22;
  light.shadow.bias = -0.0008;
  light.shadow.normalBias = 0.03;
  light.shadow.radius = 4;
  head.add(light, light.target);
  return { group: g, light };
}
