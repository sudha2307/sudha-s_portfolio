/**
 * Today's visitors, in the header and the footer: counts this visit once (the server ignores repeat visits
 * from the same person today), shows the number with a short count-up wherever [data-visits] appears, and
 * refreshes it every 90 s while the tab is open. If the counter can't be reached, it shows "—".
 */
import { EMBED } from './room';

const KEY = 'sm-visitors';
const REFRESH = 90_000;

export function initVisitors() {
  const outs = [...document.querySelectorAll<HTMLElement>('[data-visits]')];
  if (!outs.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = 0, anim = 0;

  const paint = (n: number) => outs.forEach((o) => (o.textContent = String(n)));
  function show(n: number, from: number) {
    cancelAnimationFrame(anim);
    document.getElementById('hdrClock')?.setAttribute('aria-label', `${n} visitors today`);
    if (reduced || from === n) { paint(n); shown = n; return; }
    if (shown && n > shown) outs.forEach((o) => { o.classList.remove('bump'); void o.offsetWidth; o.classList.add('bump'); });
    const t0 = performance.now(), D = 900;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      paint(Math.round(from + (n - from) * e));
      if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
    shown = n;
    try { sessionStorage.setItem(KEY, JSON.stringify({ n, day: new Date().toDateString() })); } catch {}
  }

  // moving between pages in the same visit: show the last number straight away, no flicker
  try {
    const last = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (last?.day === new Date().toDateString() && last.n > 0) { paint(last.n); shown = last.n; }
  } catch {}

  const ask = async (method: 'POST' | 'GET') => {
    try {
      const res = await fetch('/api/visitors', { method, headers: { Accept: 'application/json' }, cache: 'no-store', keepalive: method === 'POST' });
      const data = await res.json();
      if (!res.ok || !data.ok || typeof data.count !== 'number') throw new Error();
      show(data.count, shown || Math.max(0, data.count - 12));
      dispatchEvent(new Event('resize')); // the header chip may have changed width: let the pull cord re-hang beside it
    } catch {
      if (!shown) outs.forEach((o) => (o.textContent = '—'));
    }
  };

  // a room shown inside the home page only reads the number: the home page already counted this visit
  ask(EMBED ? 'GET' : 'POST');
  const tick = () => { if (!document.hidden) ask('GET'); };
  let timer = window.setInterval(tick, REFRESH);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    ask('GET');
    clearInterval(timer);
    timer = window.setInterval(tick, REFRESH);
  });
}
