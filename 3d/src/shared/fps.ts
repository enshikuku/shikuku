/** Development only: a small frame-rate counter. */
export function fpsCounter() {
  const el = document.createElement('div');
  el.id = 'fps';
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  let n = 0, t0 = performance.now(), worst = 0;
  return (ms: number, info: string) => {
    n++;
    worst = Math.max(worst, ms);
    const now = performance.now();
    if (now - t0 < 500) return;
    el.textContent = `${Math.round((n * 1000) / (now - t0))} fps, slowest ${worst.toFixed(0)} ms, ${info}`;
    n = worst = 0;
    t0 = now;
  };
}
