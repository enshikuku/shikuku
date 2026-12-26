import { Scene } from 'three';
import { makeDesk } from '../objects/desk';
import { makeRoom } from '../objects/room';
import { makeShelf } from '../objects/shelf';
import { makeMaterials } from '../shared/materials';

export function makeScene1(shadowSize: number) {
  const scene = new Scene();
  const m = makeMaterials();
  const room = makeRoom(m, shadowSize);
  scene.add(room.group, makeDesk(m), makeShelf(m));
  return { scene, shadowLights: [room.dusky], update(_t: number, _dt: number) {} };
}
