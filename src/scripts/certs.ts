/**
 * Certifications showcase: the section pins while you scroll, and the shelves glide through the middle one
 * at a time. The shelf in the centre is in focus (full opacity, full size); the others fade back by distance.
 * Scrolling rests on each shelf and glides between them, both ways; a stop between two shelves settles on
 * the nearer one. Clicking a certificate opens the viewer (prev / next, arrow keys, swipe).
 */
import { certShelves, certifications as CERTS } from '../data/site';
import { trapFocus } from './header';
import { lenis, scrollToTarget } from './smooth';

export function initCerts() {
  const found = document.getElementById('certifications');
  const view = document.getElementById('certView');
  if (!found || !view) return;
  const sec: HTMLElement = found;
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the viewer covers the whole page, header and cord included, so it lives at the page's top level
  document.body.append(view);

  /* =================== the shelves =================== */
  const track = $('shwTrack');
  const pane = sec.querySelector<HTMLElement>('.shw__view')!;
  const shelves = [...sec.querySelectorAll<HTMLElement>('.shelf')];
  const dots = [...sec.querySelectorAll<HTMLElement>('.shw__dots li')];
  const label = $('shwLabel'), count = $('shwCount');
  const n = shelves.length;

  const span = () => Math.max(1, sec.offsetHeight - innerHeight);
  const progress = () => Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / span()));
  /** scroll progress → shelf position that rests on each shelf and glides between them */
  const dwell = (x: number) => {
    const i = Math.floor(x), t = x - i, u = Math.min(1, Math.max(0, (t - 0.18) / 0.64));
    return Math.min(n - 1, i + u * u * (3 - 2 * u));
  };
  const target = () => dwell(progress() * (n - 1));
  const shelfY = (i: number) => sec.getBoundingClientRect().top + scrollY + (i / Math.max(1, n - 1)) * span();

  let centres: number[] = [];
  const measure = () => { centres = shelves.map((s) => s.offsetTop + s.offsetHeight / 2); };

  let cur = 0, raf = 0, last = 0, shown = -1;
  function showShelf(i: number) {
    if (i === shown) return;
    shown = i;
    count.textContent = String(i + 1).padStart(2, '0');
    label.textContent = certShelves[i].label;
    label.classList.remove('swap');
    void label.offsetWidth; // restart the little label animation
    label.classList.add('swap');
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    shelves.forEach((s, k) => s.classList.toggle('on', k === i));
  }
  function paint(f: number) {
    const i = Math.min(n - 2, Math.floor(f)), t = f - Math.max(0, i);
    const c = n > 1 ? centres[Math.max(0, i)] + (centres[Math.max(0, i) + 1] - centres[Math.max(0, i)]) * t : centres[0];
    track.style.transform = `translate3d(0, ${(pane.clientHeight / 2 - c).toFixed(1)}px, 0)`;
    shelves.forEach((s, k) => s.style.setProperty('--f', Math.max(0, 1 - Math.abs(k - f)).toFixed(3)));
    showShelf(Math.round(f));
  }
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(64, now - (last || now));
    last = now;
    const t = target();
    cur += (t - cur) * Math.min(1, (dt / 1000) * 9);
    if (Math.abs(t - cur) < 0.0008) cur = t;
    paint(cur);
    if (cur !== t) raf = requestAnimationFrame(frame);
  }
  const queue = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  /** stopped scrolling part-way between two shelves: settle on the nearer one (only while pinned) */
  let settleT = 0, touching = false;
  addEventListener('touchstart', () => (touching = true), { passive: true });
  addEventListener('touchend', () => (touching = false), { passive: true });
  function settle() {
    clearTimeout(settleT);
    settleT = window.setTimeout(function again() {
      if (touching) { settleT = window.setTimeout(again, 120); return; }
      const r = sec.getBoundingClientRect();
      if (r.top > 0 || r.bottom < innerHeight) return;
      const want = shelfY(Math.round(progress() * (n - 1)));
      if (Math.abs(scrollY - want) > 2) scrollToTarget(want);
    }, 240);
  }

  if (!reduced) {
    measure();
    cur = target();
    paint(cur);
    addEventListener('scroll', () => { queue(); settle(); }, { passive: true });
    addEventListener('resize', () => { measure(); queue(); });
    document.fonts?.ready.then(() => { measure(); paint(cur); });
    addEventListener('load', () => { measure(); paint(cur); }, { once: true });
    // keyboard: tabbing onto a certificate on another shelf brings that shelf to the middle
    shelves.forEach((s, i) => s.addEventListener('focusin', () => {
      if (Math.round(cur) !== i) scrollToTarget(shelfY(i));
    }));
  }

  /* =================== the viewer =================== */
  const order = certShelves.flatMap((s) => s.slugs.map((slug) => CERTS.findIndex((c) => c.slug === slug))).filter((i) => i >= 0);
  const img = $<HTMLImageElement>('cvImg');
  let at = 0, opener: HTMLElement | null = null, lenisWasStopped = false;
  const preload = (i: number) => { const im = new Image(); im.src = `/certs/${CERTS[i].slug}.webp`; };

  function show(i: number) {
    at = i;
    const c = CERTS[i];
    const pos = order.indexOf(i);
    img.classList.add('loading');
    img.onload = () => img.classList.remove('loading');
    img.width = c.w;
    img.height = c.h;
    img.src = `/certs/${c.slug}.webp`;
    img.alt = `Certificate: ${c.title}, ${c.issuer}`;
    $('cvCount').textContent = `${String(pos + 1).padStart(2, '0')} / ${String(order.length).padStart(2, '0')}`;
    $('cvTitle').textContent = c.title;
    $('cvBy').textContent = `${c.issuer} · ${c.date}`;
    $('cvDetail').textContent = c.detail;
    $('cvTag').textContent = c.category;
    const v = $<HTMLAnchorElement>('cvVerify');
    v.hidden = !c.verify;
    if (c.verify) v.href = c.verify;
    preload(order[(pos + 1) % order.length]);
    preload(order[(pos - 1 + order.length) % order.length]);
  }
  const step = (d: number) => show(order[(order.indexOf(at) + d + order.length) % order.length]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else trapFocus(view!, e);
  };
  function open(i: number) {
    opener = document.activeElement as HTMLElement;
    show(i);
    view!.hidden = false;
    requestAnimationFrame(() => view!.classList.add('on'));
    lenisWasStopped = !!lenis?.isStopped;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => $('cvClose').focus({ preventScroll: true }), 60);
  }
  function close() {
    if (view!.hidden) return;
    view!.classList.remove('on');
    document.removeEventListener('keydown', onKey, true);
    document.documentElement.style.overflow = '';
    if (!lenisWasStopped) lenis?.start();
    setTimeout(() => (view!.hidden = true), 350);
    opener?.focus?.({ preventScroll: true });
  }

  sec.querySelectorAll<HTMLButtonElement>('.cert__btn').forEach((b) => b.addEventListener('click', () => open(+b.dataset.idx!)));
  $('cvClose').addEventListener('click', close);
  $('cvPrev').addEventListener('click', () => step(-1));
  $('cvNext').addEventListener('click', () => step(1));
  view.addEventListener('click', (e) => { if (e.target === view || (e.target as HTMLElement).classList.contains('cv__stage')) close(); });
  let x0 = 0, y0 = 0;
  view.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  view.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  }, { passive: true });
}
