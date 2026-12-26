import { CylinderGeometry, Group, MeshStandardMaterial, TorusGeometry } from 'three';
import type { Materials } from '../shared/materials';
import { add, rbox } from '../shared/shapes';
import { paint } from '../shared/textures';
import { COLOR, STORY } from '../story';
import { WALL } from './room';

/** A wall clock that shows the time in Kenya (UTC+3, no summer time). */
export function makeClock(m: Materials) {
  const g = new Group();
  g.position.z = WALL + 0.02;
  const R = 1.15;
  add(g, new CylinderGeometry(R, R, 0.3, 48).rotateX(Math.PI / 2), m.ink, 0, 0, 0.15);
  add(g, new TorusGeometry(R, 0.13, 14, 56), m.ink, 0, 0, 0.3);
  const map = paint(512, 512, (c) => {
    c.fillStyle = '#fffdf6';
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.strokeStyle = COLOR.ink;
    c.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0;
      c.lineWidth = big ? 11 : 3;
      c.beginPath();
      c.moveTo(0, -226);
      c.lineTo(0, big ? -192 : -214);
      c.stroke();
      c.rotate(Math.PI / 30);
    }
    c.fillStyle = COLOR.ink;
    c.font = '600 52px Bric,"Trebuchet MS",sans-serif';
    c.textAlign = 'center';
    c.fillText(STORY.kenya, 0, 118);
  });
  const face = add(g, new CylinderGeometry(R - 0.02, R - 0.02, 0.02, 48).rotateY(Math.PI / 2).rotateX(Math.PI / 2), new MeshStandardMaterial({ map, roughness: 0.6 }), 0, 0, 0.31, false);
  face.rotation.z = 0;
  const hand = (len: number, w: number, mat: MeshStandardMaterial, z: number) => {
    const h = new Group();
    h.position.z = z;
    add(h, rbox(w, len, 0.035, 0.016, 2), mat, 0, len / 2 - 0.1, 0);
    g.add(h);
    return h;
  };
  const hh = hand(0.66, 0.1, m.ink, 0.36), mh = hand(0.95, 0.07, m.ink, 0.4), sh = hand(1.02, 0.025, m.coral, 0.44);
  add(g, new CylinderGeometry(0.07, 0.07, 0.1, 20).rotateX(Math.PI / 2), m.coral, 0, 0, 0.42);
  function update() {
    const d = new Date(Date.now() + 3 * 3600e3);
    const s = d.getUTCSeconds(), min = d.getUTCMinutes() + s / 60, h = (d.getUTCHours() % 12) + min / 60;
    const turn = -Math.PI * 2;
    sh.rotation.z = (turn * s) / 60;
    mh.rotation.z = (turn * min) / 60;
    hh.rotation.z = (turn * h) / 12;
  }
  update();
  return { group: g, update };
}
