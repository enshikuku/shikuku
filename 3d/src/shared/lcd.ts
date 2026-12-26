import { Color, Mesh, PlaneGeometry, ShaderMaterial, type CanvasTexture } from 'three';
import { COLOR, STORY } from '../story';
import { CALM, PHONE } from './device';
import { paint } from './textures';

export type Screen = {
  lines: string[]; w: number; h: number; size: number;
  align?: 'left' | 'center'; font?: string; row?: number; pad?: number; back?: string; color?: string;
  /** Seconds for one letter. */
  speed?: number; scan?: boolean; cursor?: boolean;
  /** Draws a line in its own colours, for code. */
  ink?: (c: CanvasRenderingContext2D, line: string, x: number, y: number) => void;
};
const DENSE = PHONE ? 170 : 230;

/** A small screen that types its words. They are painted once and the shader
    uncovers them letter by letter, so typing costs nothing. */
export function makeLcd(o: Screen) {
  const { lines, w, h, size } = o, n = lines.length, row = o.row ?? size * 0.9;
  const back = o.back ?? '#06170f', color = o.color ?? COLOR.led;
  const top = h / 2 - (n / 2) * row;
  let cell = 0;
  const lefts: number[] = [];
  const picture = (draw: (c: CanvasRenderingContext2D) => void): CanvasTexture => paint(Math.round(w * DENSE), Math.round(h * DENSE), (c) => {
    c.scale(DENSE, DENSE);
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.font = `${size}px ${o.font ?? 'VT,Consolas,monospace'}`;
    c.textBaseline = 'middle';
    draw(c);
  });
  const map = picture((c) => {
    cell = c.measureText('MMMMMMMMMM').width / 10; // every letter has the same width
    c.fillStyle = color;
    lines.forEach((l, i) => {
      lefts[i] = o.align === 'left' ? o.pad ?? 0.2 : (w - cell * l.length) / 2;
      const y = top + (i + 0.5) * row;
      if (o.ink) o.ink(c, l, lefts[i], y);
      else c.fillText(l, lefts[i], y);
    });
  });
  const off = picture((c) => { c.fillStyle = '#ff8b80'; c.textAlign = 'center'; c.fillText(STORY.noSignal, w / 2, h / 2); });
  const starts = lines.map((_, i) => lines.slice(0, i).reduce((s, l) => s + l.length + 1, 0));
  const total = lines.reduce((s, l) => s + l.length + 1, -1);
  const u = {
    map: { value: map }, off: { value: off }, shown: { value: 0 }, state: { value: 0 }, cursor: { value: 0 },
    starts: { value: starts }, lens: { value: lines.map((l) => l.length) }, lefts: { value: lefts },
    ink: { value: new Color(color) }, back: { value: new Color(back) },
  };
  const mat = new ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D map, off; uniform float shown, state, cursor;
      uniform float starts[${n}], lens[${n}], lefts[${n}]; uniform vec3 ink, back;
      void main(){
        vec2 p=vec2(v.x,1.-v.y)*vec2(${w.toFixed(4)},${h.toFixed(4)});
        float r=(p.y-${top.toFixed(4)})/${row.toFixed(4)}; int i=int(clamp(floor(r),0.,${n - 1}.));
        float col=(p.x-lefts[i])/${cell.toFixed(5)}, here=shown-starts[i], y=fract(r);
        vec3 c=mix(back,texture2D(map,v).rgb,step(col,here));
        float block=step(here+.08,col)*step(col,here+.88)*step(.14,y)*step(y,.86)*step(0.,here)*step(here,lens[i])*step(0.,r)*step(r,${n}.);
        c=mix(c,ink,block*cursor);
        ${o.scan === false ? '' : 'c*=.9+.1*step(.4,fract(p.y*17.));'}
        c=state<.5?back*.45:state<1.5?c:texture2D(off,v).rgb;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  let typed = 0;
  return {
    mesh: new Mesh(new PlaneGeometry(w, h), mat),
    get done() { return typed >= total; },
    restart() { typed = 0; },
    /** `awake`: the signal has been here. `on`: the router has power. */
    update(dt: number, time: number, awake: boolean, on: boolean) {
      if (!awake) typed = 0;
      else if (on) typed = CALM ? total : Math.min(total, typed + dt / (o.speed ?? 0.04));
      u.shown.value = Math.floor(typed);
      u.state.value = !awake ? 0 : on ? 1 : 2;
      u.cursor.value = o.cursor !== false && (typed < total || (!CALM && time % 1 < 0.5)) ? 1 : 0;
    },
  };
}
export type Lcd = ReturnType<typeof makeLcd>;
