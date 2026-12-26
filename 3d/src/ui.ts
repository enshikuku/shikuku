import { Vector3, type Camera } from 'three';
import { kenyaTime } from './objects/clock';
import { BOX, BUTTON } from './objects/monitor';
import type { Part } from './part';
import { BACK } from './scenes/room';
import { cue, note, once, rushed } from './shared/cue';
import { CALM, PHONE } from './shared/device';
import { pace } from './shared/lcd';
import photoUrl from './photo.jpg';
import type { Sound } from './sound';
import { HINT, LINKS, SKIP, SOUND, STORY } from './story';
import type { Trip } from './trip';
import type { World } from './world';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Real HTML controls. They are laid exactly over the things they work in the
    3D world, so touch, keyboard and screen readers all work. */
export function makeUi(world: World) {
  const room = world.room;
  const form = $<HTMLFormElement>('ask'), q = $<HTMLInputElement>('q'), search = $<HTMLButtonElement>('search');
  const power = $('power'), toast = $('toast'), back = $('back'), veil = $('veil'), end = $('end'), copy = $('copy');
  const put: Record<string, string> = {
    name: STORY.name, asklabel: STORY.ask, search: STORY.search, kenya: STORY.kenya, routerline: STORY.routerLine, power: STORY.turnOff,
    print: STORY.print, page: STORY.firstPage, portline: STORY.portLine, sea: STORY.sea, sealine: STORY.seaLine,
    rackline: STORY.rackLine, serverline: STORY.serverLine, code: STORY.code.join('\n'), run: STORY.run, found: `${STORY.sql.join(' ')} ${STORY.found}`,
    dbline: STORY.dbLine, work: STORY.link, thats: `${STORY.yeah} ${STORY.thatsMe}`, full: STORY.fullName, elabel: STORY.emailLabel, mail: LINKS.email,
    copy: STORY.copy, again: STORY.askAgain, skip: SKIP, hintword: HINT, toasttext: STORY.switchedOff, back: STORY.turnItOn,
  };
  for (const [id, text] of Object.entries(put)) $(id).textContent = text;
  $<HTMLAnchorElement>('work').href = LINKS.work;
  $<HTMLAnchorElement>('mail').href = `mailto:${LINKS.email}`;
  for (const n of ['GitHub', 'LinkedIn', 'X'] as const) { const a = $<HTMLAnchorElement>(n); a.textContent = n; a.href = LINKS[n]; }
  const time = $('time'), tell = () => { time.textContent = kenyaTime(); };
  tell();
  setInterval(tell, 20000);

  let on = true, trip!: Trip, selfTyping = true, paper = STORY.firstPage, touched = false, hover = false, blink = true;

  /* ---- the search page on the monitor ---- */
  let stale = true, page: 'ask' | 'answer' = 'ask', photo: HTMLImageElement | undefined, photoAsked = 0;
  const redraw = () => { stale = true; }; // drawn once, with the next frame
  function drawScreen() {
    stale = false;
    if (page === 'answer') return room.monitor.answer(photo);
    const focus = document.activeElement === q;
    const a = q.selectionStart ?? q.value.length, b = q.selectionEnd ?? q.value.length;
    room.monitor.draw({
      text: q.value, focus, hover: hover || document.activeElement === search,
      from: focus ? a : q.value.length, to: focus ? b : q.value.length,
      caret: (focus || selfTyping) && blink,
    });
  }
  let round = 0;
  async function typeItself() {
    if (touched) return;
    if (CALM) { q.value = STORY.question; selfTyping = false; return redraw(); }
    const mine = ++round;
    selfTyping = true;
    await wait(500);
    for (const c of STORY.question) {
      if (!selfTyping || mine !== round) return;
      room.keyboard.press(c);
      q.value += c;
      redraw();
      note('letter', 'search', c);
      cue('key', 'search', c);
      await wait(pace(c) * 1000);
    }
    if (mine !== round) return;
    selfTyping = false;
    redraw();
  }
  /** The search page came back on the screen: the question types itself again,
      unless the visitor wrote their own or is in the box. */
  let atDesk = true;
  function visit(now: boolean) {
    if (now === atDesk) return;
    atDesk = now;
    if (!now) return stopTyping();
    if (CALM || document.activeElement === q || q.value !== STORY.question) return;
    touched = false;
    q.value = '';
    redraw();
    typeItself();
  }
  const stopTyping = () => { if (selfTyping) { selfTyping = false; q.value = STORY.question; } };
  q.addEventListener('pointerdown', () => { touched = true; });
  q.addEventListener('focus', () => {
    touched = true;
    stopTyping();
    q.select(); // typing replaces the question; Enter asks it as it is
    redraw();
  });
  q.addEventListener('blur', redraw);
  q.addEventListener('input', (e) => {
    const ev = e as InputEvent;
    note('letter', 'search', ev.data ?? '');
    cue('key', 'search', ev.data ?? '');
    if (ev.inputType?.startsWith('delete')) room.keyboard.press('Backspace');
    else for (const c of (ev.data ?? '').slice(-2)) room.keyboard.press(c);
    redraw();
  });
  document.addEventListener('selectionchange', () => { if (document.activeElement === q) redraw(); });
  setInterval(() => {
    if (document.hidden || (document.activeElement !== q && !selfTyping)) { blink = true; return; }
    blink = CALM || !blink;
    redraw();
  }, 530);
  search.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; redraw(); } });
  search.addEventListener('pointerleave', () => { hover = false; redraw(); });
  for (const e of ['focus', 'blur']) search.addEventListener(e, redraw);

  function start() {
    touched = true;
    stopTyping();
    if (!q.value.trim()) q.value = STORY.question;
    if (trip.state !== 'start') return;
    room.keyboard.press('Enter', 0.22);
    q.blur();
    search.blur();
    redraw();
    setPower(true); // the question needs the router
    trip.ask();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); start(); });

  /* ---- devices ---- */
  function setPower(v: boolean) {
    if (on === v) return;
    on = v;
    room.router.press();
    room.router.setPower(v);
    toast.hidden = v;
    power.textContent = v ? STORY.turnOff : STORY.turnOn;
    power.setAttribute('aria-pressed', String(!v));
    sound?.setPower(v);
    if (!v) trip.stop();
  }
  power.addEventListener('click', () => setPower(!on));
  back.addEventListener('click', () => {
    setPower(true);
    if (!power.hidden) power.focus({ preventScroll: true });
  });
  $('print').addEventListener('click', () => { world.part.act.print?.(); });
  $('run').addEventListener('click', () => { world.part.act.run?.(); $('console').textContent = STORY.ran; });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(LINKS.email); copy.textContent = STORY.copied; } catch { copy.textContent = STORY.hold; }
    setTimeout(() => { copy.textContent = STORY.copy; }, 1800);
  });
  const hots = [...document.querySelectorAll<HTMLElement>('.hot')];
  for (const h of hots) {
    h.addEventListener('click', () => trip.stop());
    h.addEventListener('focus', () => { if (h.matches(':focus-visible')) trip.stop(); });
  }

  /* ---- sound ---- */
  let sound: Sound | undefined, heard = true;
  try { heard = localStorage.getItem('sound') !== 'off'; } catch { /* private window */ }
  const speaker = $('sound'), chime = once('chime', 'answer');
  const tellSound = () => { speaker.setAttribute('aria-label', heard ? SOUND.off : SOUND.on); speaker.classList.toggle('off', !heard); };
  tellSound();
  speaker.addEventListener('click', () => {
    heard = !heard;
    tellSound();
    try { localStorage.setItem('sound', heard ? 'on' : 'off'); } catch { /* private window */ }
    sound?.set(heard);
  });
  document.addEventListener('click', (e) => { const b = (e.target as Element).closest?.('button'); if (b && b.id !== 'run') cue('click', 'button'); });

  /* ---- skip and ask again ---- */
  $('skip').addEventListener('click', (e) => {
    e.preventDefault();
    touched = true;
    stopTyping();
    setPower(true);
    trip.jump(Infinity, () => setTimeout(() => $('thats').focus({ preventScroll: true }), 100));
  });
  $('again').addEventListener('click', () => {
    setPower(true);
    trip.jump(0, () => setTimeout(() => { if (!PHONE) q.focus({ preventScroll: true }); }, 300));
  });

  /* ---- lay the real controls over the 3D ones ---- */
  const v = new Vector3();
  function lay(el: HTMLElement, points: Vector3[], camera: Camera, least = 44) {
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (const p of points) {
      v.copy(p).project(camera);
      const x = ((v.x + 1) / 2) * world.width, y = ((1 - v.y) / 2) * world.height;
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    const w = Math.max(least, r - l), h = Math.max(least, b - t);
    el.style.transform = `translate(${((l + r - w) / 2).toFixed(1)}px,${((t + b - h) / 2).toFixed(1)}px)`;
    el.style.width = w.toFixed(1) + 'px';
    el.style.height = h.toFixed(1) + 'px';
  }
  const inputCorners = room.monitor.corners(BOX), buttonCorners = room.monitor.corners(BUTTON);
  const deskEdge = new Vector3(0, -0.35, 4.6);
  /* ---- the scroll hint ---- */
  const hint = $('hint');
  const hideHint = () => hint.classList.remove('on');
  for (const e of ['wheel', 'touchmove', 'scroll'] as const) addEventListener(e, hideHint, { passive: true });
  const show = (el: HTMLElement, yes: boolean) => { if (el.hidden === yes) el.hidden = !yes; };

  return {
    get power() { return on; },
    /** True while someone is typing or using a device. */
    busy: () => !on || document.activeElement === q || !!world.part.busy?.() || !!document.activeElement?.matches('.hot:focus-visible'),
    start,
    attach(t: Trip) { trip = t; },
    typeItself,
    /** Keeps what was typed before the 3D world was ready. */
    adopt(early: { asked: boolean; typed: boolean }) {
      if (early.typed || early.asked) { touched = true; selfTyping = false; }
      redraw();
      if (early.asked) start();
    },
    color: '#1b2947',
    loadSound() { import('./sound').then((m) => { sound = m.makeSound(heard); sound.setPower(on); }).catch(() => {}); },
    /** What can be heard here. */
    hear(id: string, part: Part | null, veiled: number) {
      const near = rushed() ? 0 : 1 - veiled;
      sound?.beds(id === 'sea' ? near : 0, (part?.hum?.() ?? 0) * near, part === room && room.printer.feeding ? near : 0);
      chime(room.answer.live);
    },
    cut(change: () => void) {
      veil.classList.add('on');
      setTimeout(() => { change(); requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on'))); }, 230);
    },
    loadPhoto() {
      if (photo || performance.now() < photoAsked) return;
      photoAsked = performance.now() + 3000; // a lost connection: try again later
      const i = $<HTMLImageElement>('photo');
      i.src = photoUrl;
      i.decode().then(() => { photo = i; redraw(); }).catch(() => {});
    },
    update(part: Part | null, t: number, camera: Camera, veiled: number) {
      const inRoom = part === room, home = inRoom && t >= BACK;
      if (home !== (page === 'answer')) { page = home ? 'answer' : 'ask'; stale = true; }
      if (stale && inRoom) drawScreen();
      if (paper !== room.printer.text) $('page').textContent = paper = room.printer.text;
      visit(inRoom && (room.desk.live || (atDesk && t < 0.3)));
      const asking = inRoom && t < 0.3;
      show(form, asking);
      if (asking) { lay(q, inputCorners, camera); lay(search, buttonCorners, camera); }
      for (const h of hots) {
        const spot = part?.hot.find((x) => x.id === h.id);
        const near = !!spot && t > spot.from && t < spot.to && veiled < 0.3;
        show(h, near);
        if (near) lay(h, spot.corners(), camera);
      }
      const calmNow = trip.still > 5 && trip.state !== 'moving' && trip.state !== 'end' && !selfTyping && !!part && veiled < 0.05
        && !home && !this.busy() && part.quiet?.() !== false;
      if (calmNow !== hint.classList.contains('on')) hint.classList.toggle('on', calmNow);
      const ending = home && t > BACK + 1.9;
      show(end, ending);
      if (ending) {
        v.copy(deskEdge).project(camera);
        const top = ((1 - v.y) / 2) * world.height;
        end.style.top = Math.max(8, Math.min(top, innerHeight - end.offsetHeight - 10)).toFixed(0) + 'px';
      }
    },
  };
}
