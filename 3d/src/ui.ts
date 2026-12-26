import { Box3, Vector3, type Camera, type Mesh } from 'three';
import { BOX, BUTTON } from './objects/monitor';
import type { makeScene1 } from './scenes/scene1';
import { SKIP, STORY } from './story';
import type { Trip } from './trip';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Real HTML controls. The search box and the power button are laid exactly
    over their 3D twins, so touch, keyboard and screen readers all work. */
export function makeUi(scene: ReturnType<typeof makeScene1>, calm: boolean) {
  const form = $<HTMLFormElement>('ask'), q = $<HTMLInputElement>('q'), search = $<HTMLButtonElement>('search');
  const power = $<HTMLButtonElement>('power'), pill = $('pill'), play = $<HTMLButtonElement>('play'), skip = $<HTMLButtonElement>('skip');
  const again = $<HTMLButtonElement>('again'), toast = $('toast'), back = $<HTMLButtonElement>('back'), veil = $('veil');
  $('name').textContent = STORY.name;
  $('asklabel').textContent = STORY.ask;
  search.textContent = STORY.search;
  $('routerline').textContent = STORY.routerLine;
  $('kenya').textContent = STORY.kenya;
  skip.textContent = SKIP;
  again.textContent = STORY.askAgain;
  $('toasttext').textContent = STORY.switchedOff;
  back.textContent = STORY.turnItOn;
  const time = $('time');
  const tell = () => { time.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' }); };
  tell();
  setInterval(tell, 20000);

  let on = true, trip!: Trip, selfTyping = true, hover = false, blink = true;

  /* ---- the search page on the monitor ---- */
  let stale = true;
  const redraw = () => { stale = true; }; // drawn once, with the next frame
  function drawScreen() {
    stale = false;
    const focus = document.activeElement === q;
    const from = q.selectionStart ?? q.value.length, to = q.selectionEnd ?? q.value.length;
    scene.monitor.draw({
      text: q.value, focus, hover: hover || document.activeElement === search,
      from: focus ? from : q.value.length, to: focus ? to : q.value.length,
      caret: (focus || selfTyping) && blink,
    });
  }
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  async function typeItself() {
    if (calm) { q.value = STORY.question; selfTyping = false; return redraw(); }
    q.value = '';
    redraw();
    await wait(900);
    for (const c of STORY.question) {
      if (!selfTyping) return;
      scene.keyboard.press(c);
      await wait(45);
      if (!selfTyping) return;
      q.value += c;
      redraw();
      await wait(c === ' ' ? 130 : 85);
    }
    await wait(900);
    selfTyping = false;
    redraw();
  }
  q.addEventListener('focus', () => {
    if (selfTyping) { selfTyping = false; q.value = STORY.question; }
    q.select(); // typing replaces the question; Enter asks it as it is
    redraw();
  });
  q.addEventListener('blur', redraw);
  q.addEventListener('input', (e) => {
    const ev = e as InputEvent;
    if (ev.inputType?.startsWith('delete')) scene.keyboard.press('Backspace');
    else for (const c of (ev.data ?? '').slice(-2)) scene.keyboard.press(c);
    redraw();
  });
  document.addEventListener('selectionchange', () => { if (document.activeElement === q) redraw(); });
  setInterval(() => {
    if (document.hidden || (document.activeElement !== q && !selfTyping)) { blink = true; return; }
    blink = calm || !blink;
    redraw();
  }, 530);
  search.addEventListener('pointerenter', () => { hover = true; redraw(); });
  search.addEventListener('pointerleave', () => { hover = false; redraw(); });
  for (const e of ['focus', 'blur']) search.addEventListener(e, redraw);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (selfTyping) { selfTyping = false; q.value = STORY.question; }
    const byKey = document.activeElement === q || search.matches(':focus-visible');
    scene.keyboard.press('Enter', 0.22);
    q.blur();
    search.blur();
    redraw();
    start();
    if (byKey) setTimeout(() => { if (!pill.hidden) play.focus({ preventScroll: true }); }, 700);
  });

  /* ---- the router's power ---- */
  function setPower(v: boolean) {
    if (on === v) return;
    on = v;
    scene.router.press();
    scene.router.setPower(v);
    toast.hidden = v;
    power.textContent = v ? STORY.turnOff : STORY.turnOn;
    power.setAttribute('aria-pressed', String(!v));
    if (!v) trip.pause();
  }
  power.textContent = STORY.turnOff;
  power.addEventListener('click', () => setPower(!on));
  back.addEventListener('click', () => {
    const had = document.activeElement === back;
    setPower(true);
    if (had) (power.hidden ? (pill.hidden ? again : play) : power).focus({ preventScroll: true });
  });

  /* ---- trip buttons ---- */
  function start() {
    setPower(true); // a trip needs the router
    trip.play();
  }
  play.addEventListener('click', () => (trip.state === 'playing' ? trip.pause() : start()));
  skip.addEventListener('click', () => { setPower(true); trip.jump(Infinity); });
  again.addEventListener('click', () => {
    setPower(true);
    trip.jump(0);
    setTimeout(() => q.focus({ preventScroll: true }), 420);
  });
  function changed() {
    const s = trip.state, inPill = pill.contains(document.activeElement), atEnd = document.activeElement === again;
    pill.inert = pill.hidden = s === 'start' || s === 'end';
    again.hidden = s !== 'end';
    play.textContent = s === 'playing' ? STORY.pause : STORY.goOn;
    if (inPill && s === 'end') again.focus({ preventScroll: true });
    if (atEnd && s === 'paused') play.focus({ preventScroll: true });
  }

  /* ---- lay the real controls over the 3D ones ---- */
  const box = new Box3(), v = new Vector3();
  function lay(el: HTMLElement, points: Vector3[], camera: Camera, least = 0) {
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (const p of points) {
      v.copy(p).project(camera);
      const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight;
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    const w = Math.max(least, r - l), h = Math.max(least, b - t);
    el.style.transform = `translate(${(l + r - w) / 2}px,${(t + b - h) / 2}px)`;
    el.style.width = w + 'px';
    el.style.height = h + 'px';
  }
  const inputCorners = scene.monitor.corners(BOX), buttonCorners = scene.monitor.corners(BUTTON);
  const capCorners = (cap: Mesh) => {
    box.setFromObject(cap);
    return [box.min.clone(), box.max.clone(), new Vector3(box.min.x, box.max.y, box.max.z), new Vector3(box.max.x, box.min.y, box.max.z)];
  };
  let routerCorners: Vector3[] | undefined;

  return {
    get power() { return on; },
    attach(t: Trip) { trip = t; changed(); typeItself(); },
    changed,
    cut(change: () => void) {
      veil.classList.add('on');
      setTimeout(() => { change(); requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on'))); }, 230);
    },
    reveal() {
      veil.classList.remove('on');
      setTimeout(() => $('wait').remove(), 400);
    },
    update(t: number, camera: Camera) {
      if (stale) drawScreen();
      const asking = t < 0.3;
      if (form.hidden === asking) form.hidden = !asking;
      if (asking) {
        lay(q, inputCorners, camera, 44);
        lay(search, buttonCorners, camera, 44);
      }
      const near = t > 9.9 && t < 17.4;
      if (power.hidden === near) power.hidden = !near;
      if (near) lay(power, (routerCorners ??= capCorners(scene.router.cap)), camera, 44);
    },
  };
}
