import {
  BackSide, Color, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry,
  type Object3D, type Texture, type WebGLRenderer,
} from 'three';
import { COLOR } from '../story';
import { smudge, wood } from './textures';

/** Cheap material for large dull surfaces: walls, floor, books. */
export const matte = (color: string, map: Texture | null = null) =>
  new MeshLambertMaterial({ map, color: new Color(color).multiplyScalar(1.12) });

const std = (color: string, roughness: number, metalness = 0, env = 1) =>
  new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: env });

/** One of each, shared by every object, so the browser compiles few shaders. */
export function makeMaterials() {
  const desk = std('#ffffff', 0.5);
  desk.map = wood('#c79a68', '#8a5c33', 7, 1);
  const shelf = matte('#ffffff', wood('#b58452', '#7a4f2c', 21, 1));
  const floor = matte('#ffffff', wood('#94694a', '#573722', 33, 6, [8, 6]));
  return {
    desk, shelf, floor,
    ink: std('#33466c', 0.46, 0, 1.5),
    inkSoft: std('#1a2640', 0.75),
    steel: std('#ccd5e2', 0.35, 0.55),
    chrome: std('#dfe5ee', 0.2, 0.95, 1.6),
    rubber: matte('#20242e'),
    white: std('#f4f1ea', 0.45),
    cream: std(COLOR.cream, 0.5),
    coral: std('#ef7061', 0.3),
    teal: std('#3aa3a6', 0.42),
    brass: std('#dcb468', 0.34, 0.75, 1.6),
    trim: matte('#fbf3e3'),
  };
}
export type Materials = ReturnType<typeof makeMaterials>;

let smudgeMat: MeshBasicMaterial | undefined;
/** Contact shadow: a flat smudge just above a surface. */
export function ground(parent: Object3D, x: number, y: number, z: number, w: number, d: number, opacity = 0.6) {
  smudgeMat ??= new MeshBasicMaterial({ map: smudge(), transparent: true, depthWrite: false });
  const mat = smudgeMat.clone();
  mat.opacity = opacity;
  const m = new Mesh(new PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.012, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

/** A tiny room with a warm and a cool lamp, baked once for soft reflections. */
export function reflections(renderer: WebGLRenderer) {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(20, 24, 12), new MeshBasicMaterial({ color: '#4c4238', side: BackSide })));
  const panel = (color: string, k: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel('#ffc98a', 7, 7, 5, -9, 9, 5);
  panel('#a9c4ff', 4, 7, 8, -12, 3, -6);
  panel('#fff1dc', 2.2, 12, 5, 7, 11, 7);
  panel('#7d5a3a', 1, 40, 40, 0, -12, 0);
  const gen = new PMREMGenerator(renderer);
  const map = gen.fromScene(s, 0.05).texture;
  gen.dispose();
  return map;
}
