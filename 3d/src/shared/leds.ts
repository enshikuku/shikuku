import { Color, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial, SphereGeometry } from 'three';
import { COLOR } from '../story';
import { CALM } from './device';

/** Small blinking lights. The shader does the blinking. */
export function makeLeds(at: [number, number, number][], radius = 0.066) {
  const u = { time: { value: 0 }, on: { value: 0 } };
  const mat = new ShaderMaterial({
    uniforms: u,
    vertexShader: `attribute vec3 tint; attribute float beat; uniform float time,on; varying vec3 c;
      void main(){ float lit=on*(${CALM ? '1.' : 'step(-.3,sin(time*(3.+beat*2.3)+beat*9.))'}); c=mix(vec3(.018,.03,.065),tint,lit);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
  });
  const mesh = new InstancedMesh(new SphereGeometry(radius, radius < 0.05 ? 5 : 8, radius < 0.05 ? 3 : 6), mat, at.length);
  const tint = new Float32Array(at.length * 3), beat = new Float32Array(at.length);
  const colours = [COLOR.teal, COLOR.amber, COLOR.sky].map((c) => new Color(c));
  at.forEach((p, i) => {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(...p));
    colours[i % 3].toArray(tint, i * 3);
    beat[i] = (i * 0.618) % 1.7;
  });
  mesh.geometry.setAttribute('tint', new InstancedBufferAttribute(tint, 3));
  mesh.geometry.setAttribute('beat', new InstancedBufferAttribute(beat, 1));
  mesh.frustumCulled = false;
  return { mesh, update(time: number, on: boolean) { u.time.value = time; u.on.value = on ? 1 : 0; } };
}
