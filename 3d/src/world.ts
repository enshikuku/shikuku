import { Mesh, PCFShadowMap, NeutralToneMapping, WebGLRenderer, type MeshStandardMaterial, type Object3D, type ShaderMaterial, type Texture } from 'three';
import type { Part } from './part';
import { BACK, DONE, makeRoomPart, OUT } from './scenes/room';
import { reflections } from './shared/materials';
import { Quality } from './shared/quality';
import type { Stop } from './trip';

type Id = 'room' | 'shore' | 'sea' | 'aisle' | 'hall';
/** The sets in the order of the trip. `at` is the set's own time when the trip
    enters it; `out` is the colour the picture passes through on leaving. */
const stop = (from: number, to: number, at = from + 0.6): Stop => ({ from, to, at });
const ROUTE: { id: Id; at: number; long: number; out: string; stops: Stop[] }[] = [
  { id: 'room', at: 0, long: OUT, out: '#0a1222', stops: [stop(0, 0, 0), stop(9.3, 11.2), stop(15.3, 17.6), stop(21, 23.1)] },
  { id: 'shore', at: 0, long: 6.4, out: '#1f7199', stops: [] },
  { id: 'sea', at: 0, long: 8.6, out: '#0a1222', stops: [stop(2.5, 4.8)] },
  { id: 'aisle', at: 0, long: 11, out: '#2a4580', stops: [stop(1.8, 2.9), stop(6.7, 8.9)] },
  { id: 'hall', at: 0, long: 15, out: '#fdfdfb', stops: [stop(1.7, 3.8), stop(5.8, 8.2), stop(10.6, 12.9)] },
  { id: 'room', at: BACK, long: DONE - BACK, out: '', stops: [] },
];
const from = ROUTE.map((_, i) => ROUTE.slice(0, i).reduce((s, r) => s + r.long, 0));
export const END = from.at(-1)! + ROUTE.at(-1)!.long;
export const STOPS = [...ROUTE.flatMap((r, i) => r.stops.map((s) => stop(from[i] + s.from, from[i] + s.to, from[i] + s.at))), stop(END, END, END)];
const FADE = 0.5;

const loaders: Record<Exclude<Id, 'room'>, () => Promise<(env: Texture | null) => Part>> = {
  shore: async () => (await import('./scenes/shore')).makeShore,
  sea: async () => (await import('./scenes/sea')).makeSea,
  aisle: async () => (await import('./scenes/aisle')).makeAisle,
  hall: async () => (await import('./scenes/hall')).makeHall,
};

function textures(root: Object3D) {
  const all = new Set<Texture>();
  root.traverse((o) => {
    if (!('material' in o)) return;
    const m = o.material as MeshStandardMaterial & Partial<ShaderMaterial>;
    for (const t of [m.map, m.emissiveMap]) if (t) all.add(t);
    for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) all.add(u.value);
  });
  return all;
}

/** Draws one set at a time, and keeps only the current and the next one in
    the graphics memory. */
export class World {
  readonly renderer: WebGLRenderer;
  readonly quality: Quality;
  readonly room: ReturnType<typeof makeRoomPart>;
  width = 1;
  height = 1;
  private parts = new Map<Id, Part>();
  private coming = new Map<Id, Promise<void>>();
  private fresh = new Set<Id>(); // not drawn since it was loaded
  private env: Texture | null;
  private index = -1;

  constructor(private canvas: HTMLCanvasElement, private giveUp: () => void) {
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 1.06;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.shadowMap.autoUpdate = false; // shadows are drawn once: nothing big moves
    this.quality = new Quality(r, () => this.resize(true));
    this.env = reflections(r);
    this.room = makeRoomPart(this.env);
    this.parts.set('room', this.room);
    this.resize(true);
  }

  resize(force = false) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!force && w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(this.quality.pixelRatio);
    this.renderer.setSize(w, h, false);
    for (const p of this.parts.values()) this.fit(p);
    this.renderer.shadowMap.needsUpdate = true;
  }
  private fit(p: Part) {
    p.fit(this.width / this.height);
    if (p.shadow) p.shadow.castShadow = this.quality.shadows;
  }

  /** Gets a set ready: code, shaders and pictures. */
  load(id: Id): Promise<void> {
    let p = this.coming.get(id);
    if (!p) {
      p = (async () => {
        if (!this.parts.has(id)) this.parts.set(id, (await loaders[id as Exclude<Id, 'room'>]())(this.env));
        const part = this.parts.get(id)!;
        this.fit(part);
        part.look(0);
        const first = id === 'room' && this.index < 0;
        for (const t of textures(part.scene)) {
          this.renderer.initTexture(t);
          if (!first) await new Promise(requestAnimationFrame); // one picture a frame, so the trip stays smooth
        }
        await this.renderer.compileAsync(part.scene, part.camera);
        this.fresh.add(id);
        this.ready.add(id);
      })();
      p.catch(() => {
        // a lost connection: try again a little later, then open the light version
        if (++this.fails >= 6 && this.where(this.now).id === id) return this.giveUp();
        setTimeout(() => this.coming.delete(id), 2000);
      });
      this.coming.set(id, p);
    }
    return p;
  }
  private ready = new Set<Id>();
  private fails = 0;
  private now = 0;
  /** Frees the graphics memory of a set. It is sent again when needed. */
  private free(id: Id) {
    if (!this.ready.delete(id)) return;
    this.coming.delete(id);
    const part = this.parts.get(id)!;
    part.scene.traverse((o) => { if ('geometry' in o) (o as Mesh).geometry.dispose(); });
    for (const t of textures(part.scene)) t.dispose();
  }

  where(T: number) {
    let i = ROUTE.length - 1;
    while (T < from[i]) i--;
    const { id, at } = ROUTE[i], t = at + T - from[i];
    // how much of the passing colour covers the picture
    const into = i ? 1 - (T - from[i]) / FADE : 0, away = i < ROUTE.length - 1 ? 1 - (from[i + 1] - T) / FADE : 0;
    const k = Math.min(1, Math.max(0, into, away));
    return { i, id, t, veil: k * k * (3 - 2 * k), color: ROUTE[away > into ? i : i - 1]?.out ?? '' };
  }
  isReady = (T: number) => this.ready.has(this.where(Math.min(END, T + 0.05)).id);
  get part(): Part { return this.parts.get(ROUTE[Math.max(0, this.index)].id) ?? this.room; }

  /** Draws the moment T. Returns null while its set is still loading. */
  draw(T: number, time: number, dt: number, on: boolean) {
    const w = this.where((this.now = T));
    if (w.i !== this.index) {
      if (this.index >= 0) this.parts.get(ROUTE[this.index].id)?.leave?.();
      this.index = w.i;
      this.renderer.shadowMap.needsUpdate = true;
      const keep = [w.id, ROUTE[w.i + 1]?.id];
      for (const id of [...this.ready]) if (!keep.includes(id)) this.free(id);
    }
    if (!this.ready.has(w.id)) { this.load(w.id).catch(() => {}); return null; }
    const next = ROUTE[w.i + 1];
    if (next && T > 1) this.load(next.id).catch(() => {});
    const part = this.parts.get(w.id)!;
    part.look(w.t);
    part.update({ t: w.t, time, dt, on });
    const first = this.fresh.delete(w.id), culled: Object3D[] = [];
    if (first) part.scene.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } }); // send every shape now
    this.renderer.render(part.scene, part.camera);
    for (const o of culled) o.frustumCulled = true;
    return { ...w, part };
  }
}
