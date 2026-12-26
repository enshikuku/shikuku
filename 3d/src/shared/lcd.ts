import { Color, Mesh, PlaneGeometry, ShaderMaterial, type CanvasTexture } from 'three';
import { COLOR, STORY } from '../story';
import { cue, note, paused } from './cue';
import { CALM, PHONE } from './device';
import { paint } from './textures';

export type Screen = {
  lines: string[]; w: number; h: number; size: number;
  align?: 'left' | 'center'; font?: string; row?: number; pad?: number; back?: string; color?: string;
  scan?: boolean;
  /** The name of this display, for its key sounds. */
  who?: string;
  /** Only what this finds in a line (its first group) is typed. The rest is
      already there. */
  only?: RegExp;
  /** Draws a line in its own colours, for code. */
  ink?: (c: CanvasRenderingContext2D, line: string, x: number, y: number) => void;
};
const DENSE = PHONE ? 170 : 230;

/** Seconds until the next letter: like a person, and slower after a sentence. */
export const pace = (last: string) => 0.06 + Math.random() * 0.04 + (/[.?!]/.test(last) ? 0.2 + Math.random() * 0.1 : 0);
const ALL = 999;

/** A small screen that types its words, one key sound for each letter. They
    are painted once and the shader uncovers them, so typing costs nothing. */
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
  // the letters to type, in order. The end of a row stands for the space there.
  const spots = lines.map((l) => (o.only ? l.match(o.only)?.[1] ?? '' : l));
  const first = lines.map((l, i) => (o.only ? (spots[i] ? l.indexOf(spots[i], l.search(o.only) + 1) : ALL) : 0));
  const keys = spots.flatMap((s, row) => {
    const all = [...s].map((char, i) => ({ char, row, col: first[row] + i }));
    if (!o.only && row < n - 1) all.push({ char: ' ', row, col: s.length });
    return all;
  });
  const total = keys.length;
  const u = {
    map: { value: map }, off: { value: off }, seen: { value: [...first] }, state: { value: 0 }, cursor: { value: 0 },
    rest: { value: lines.map((_, i) => (o.only && spots[i] ? first[i] + spots[i].length : ALL)) }, lefts: { value: lefts }, spot: { value: [0, 0] },
    ink: { value: new Color(color) }, back: { value: new Color(back) },
  };
  const mat = new ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D map, off; uniform float state, cursor; uniform vec2 spot;
      uniform float seen[${n}], rest[${n}], lefts[${n}]; uniform vec3 ink, back;
      void main(){
        vec2 p=vec2(v.x,1.-v.y)*vec2(${w.toFixed(4)},${h.toFixed(4)});
        float r=(p.y-${top.toFixed(4)})/${row.toFixed(4)}; int i=int(clamp(floor(r),0.,${n - 1}.));
        float col=(p.x-lefts[i])/${cell.toFixed(5)}, y=fract(r);
        vec3 c=mix(back,texture2D(map,v).rgb,max(step(col,seen[i]),step(rest[i],col)));
        float block=step(spot.y+.08,col)*step(col,spot.y+.88)*step(.14,y)*step(y,.86)*step(abs(floor(r)-spot.x),.5);
        c=mix(c,ink,block*cursor);
        ${o.scan === false ? '' : 'c*=.9+.1*step(.4,fract(p.y*17.));'}
        c=state<.5?back*.45:state<1.5?c:texture2D(off,v).rgb;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  let typed = 0, wait = 0;
  const show = () => {
    u.seen.value = first.map((f, i) => f + keys.slice(0, typed).filter((k) => k.row === i).length);
    const k = keys[typed];
    u.spot.value = k ? [k.row, k.col] : [n - 1, lines[n - 1].length];
  };
  show();
  return {
    mesh: new Mesh(new PlaneGeometry(w, h), mat),
    get done() { return typed >= total; },
    /** `awake`: the signal has been here. `on`: the router has power. */
    update(dt: number, time: number, awake: boolean, on: boolean) {
      const before = typed;
      if (!awake) { typed = 0; wait = 0.12; }
      else if (on && typed < total && !paused()) {
        if (CALM) typed = total;
        else if ((wait -= dt) <= 0) {
          const { char } = keys[typed++];
          wait = Math.max(wait, -0.02) + pace(char);
          note('letter', o.who ?? '', char);
          cue('key', o.who ?? '', char);
        }
      }
      if (typed !== before) show();
      u.state.value = !awake ? (o.only && on ? 1 : 0) : on ? 1 : 2;
      u.cursor.value = awake && (typed < total || (!CALM && time % 1 < 0.5)) ? 1 : 0;
    },
  };
}
export type Lcd = ReturnType<typeof makeLcd>;
