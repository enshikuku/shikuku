import {
  BackSide, Color, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator,
  Scene, SphereGeometry, type Material, type Object3D, type Texture, type WebGLRenderer,
} from 'three';
import { COLOR } from '../story';
import { PHONE } from './device';
import { smudge, wood } from './textures';

/** How a surface shines. Parts with the same finish are drawn together. */
export type Finish = 'matte' | 'soft' | 'gloss' | 'metal' | 'lit';
const ROUGH = { matte: 1, soft: 0.5, gloss: 0.3, metal: 0.3, lit: 1 };

function raw(finish: Finish, color: Color, map: Texture | null, vertexColors = false): Material {
  if (finish === 'lit') return new MeshBasicMaterial({ color, map, vertexColors, toneMapped: false });
  if (finish === 'matte') return new MeshLambertMaterial({ color, map, vertexColors });
  if (PHONE) {
    // no reflections to look up: one cheap highlight gives the toy its shine
    const shine = { soft: [22, 0.09], gloss: [70, 0.3], metal: [40, 0.42] }[finish];
    return new MeshPhongMaterial({ color, map, vertexColors, shininess: shine[0], specular: new Color().setScalar(shine[1]) });
  }
  return new MeshStandardMaterial({ color, map, vertexColors, roughness: ROUGH[finish], metalness: finish === 'metal' ? 0.6 : 0, envMapIntensity: finish === 'metal' ? 1.5 : 1 });
}

/** A material that `bake` may join with others of the same finish. */
export function finish(color: string, how: Finish = 'soft', map: Texture | null = null) {
  const c = new Color(color);
  if (how === 'matte') c.multiplyScalar(1.12);
  const m = raw(how, c, map);
  m.userData.finish = how;
  return m;
}
const shared = new Map<string, Material>();
export const joined = (how: Finish) => {
  if (!shared.has(how)) shared.set(how, raw(how, new Color('#ffffff'), null, true));
  return shared.get(how)!;
};

/** One of each, shared by every object. */
export function makeMaterials() {
  return {
    ink: finish('#33466c'),
    inkSoft: finish('#1e2b49'),
    slate: finish('#22304f'),
    steel: finish('#ccd5e2', 'metal'),
    rubber: finish('#1c2130', 'matte'),
    white: finish('#f4f1ea'),
    cream: finish(COLOR.cream),
    coral: finish('#ef7061', 'gloss'),
    teal: finish('#3aa3a6'),
    amber: finish(COLOR.amber),
    brass: finish('#dcb468', 'metal'),
  };
}
export type Materials = ReturnType<typeof makeMaterials>;
export const M = makeMaterials();
let woods: { desk: Material; shelf: Material } | undefined;
export const woodMaterials = () => (woods ??= {
  desk: finish('#ffffff', 'soft', wood('#c08f5c', '#85572f', 7, 1)),
  shelf: finish('#ffffff', 'matte', wood('#a87544', '#6d4526', 21, 1)),
});

let smudgeMap: Texture | undefined;
/** Contact shadow: a flat smudge just above a surface. */
export function ground(parent: Object3D, x: number, y: number, z: number, w: number, d: number, opacity = 0.6) {
  smudgeMap ??= smudge();
  const mat = new MeshBasicMaterial({ map: smudgeMap, transparent: true, depthWrite: false, opacity });
  const m = new Mesh(new PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.012, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

let reflected: Texture | undefined;
/** A tiny room with a warm and a cool lamp, baked once for soft reflections. */
export function reflections(renderer: WebGLRenderer) {
  if (PHONE) return null;
  if (reflected) return reflected;
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(20, 24, 12), new MeshBasicMaterial({ color: '#3a3f55', side: BackSide })));
  const panel = (color: string, k: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel('#ffc98a', 7, 7, 5, -9, 9, 5);
  panel('#a9c4ff', 4, 7, 8, -12, 3, -6);
  panel('#fff1dc', 2.2, 12, 5, 7, 11, 7);
  panel('#6d543f', 1, 40, 40, 0, -12, 0);
  const gen = new PMREMGenerator(renderer);
  reflected = gen.fromScene(s, 0.05).texture;
  gen.dispose();
  return reflected;
}
