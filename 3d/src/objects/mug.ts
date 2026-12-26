import { Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, TorusGeometry, Vector2 } from 'three';
import { ground, type Materials } from '../shared/materials';
import { add } from '../shared/shapes';

export function makeMug(m: Materials) {
  const g = new Group();
  g.position.set(5.6, 0, 0.7);
  g.rotation.y = -0.5;
  const pts = [[0, 0], [0.5, 0], [0.6, 0.05], [0.64, 0.16], [0.64, 1.3], [0.61, 1.36], [0.56, 1.3], [0.55, 0.3], [0.5, 0.2], [0, 0.2]];
  add(g, new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 48), m.coral);
  add(g, new TorusGeometry(0.36, 0.095, 14, 28, Math.PI * 1.12).rotateZ(-Math.PI * 0.56), m.coral, 0.6, 0.7, 0);
  add(g, new CylinderGeometry(0.56, 0.56, 0.02, 32), new MeshStandardMaterial({ color: '#4a2817', roughness: 0.15 }), 0, 1.13, 0, false);
  ground(g, 0, 0, 0, 2, 2, 0.75);

  // steam: two soft wisps that always face the camera
  const steam = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { t: { value: 0 }, color: { value: new Color('#fff1df') } },
    vertexShader: `varying vec2 v;
      void main(){ v=uv; vec4 p=modelMatrix*vec4(0.,position.y,0.,1.);
      vec3 side=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
      p.xyz+=normalize(side)*position.x; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec2 v; uniform float t; uniform vec3 color;
      float wisp(float k,float w){ float y=v.y;
        float x=.5+(sin(y*5.-t*1.1+k)*.13+sin(y*11.-t*1.9+k*2.3)*.05)*y+(k-1.)*.06;
        return smoothstep(w*(.35+y),0.,abs(v.x-x)); }
      void main(){ float a=(wisp(0.,.2)*.6+wisp(2.,.15)*.5);
        a*=smoothstep(0.,.12,v.y)*pow(1.-v.y,1.4); gl_FragColor=vec4(color,a*.26);
        #include <colorspace_fragment>
      }`,
  });
  const s = new Mesh(new PlaneGeometry(1.5, 2.3), steam);
  s.position.set(0, 2.3, 0);
  s.renderOrder = 3;
  g.add(s);
  return { group: g, update: (time: number) => { steam.uniforms.t.value = time; }, still: () => { s.visible = false; } };
}
