/**
 * The ability card's motion: it leans toward the pointer, follows a finger, answers the phone's own tilt,
 * sways gently when left alone, and flips on a click or tap (a drag only turns it).
 * The loop runs only while the card is open.
 */
import { trapFocus } from './header';
import { lenis } from './smooth';

const MAX = 16; // degrees of tilt at the card's edge

export function initAbilityCard() {
  const holo = document.getElementById('holo');
  const card = document.getElementById('hc');
  const openBtn = document.getElementById('holoOpen');
  if (!holo || !card || !openBtn) return;
  const closeBtn = document.getElementById('holoClose')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // warm the portrait once the page is idle, so the card never opens half-drawn
  const warm = () => { const i = new Image(); i.src = card.querySelector<HTMLImageElement>('.hc__me')!.src; };
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 3000);

  let raf = 0, isOpen = false, opener: HTMLElement | null = null, lenisWasStopped = false;
  // current and target tilt (-1..1 on each axis) and "lift" (how close the light is)
  const cur = { x: 0, y: 0, l: 0 }, tgt = { x: 0, y: 0, l: 0 };
  let lastInput = 0, drag: { id: number; x0: number; y0: number; t0: number; moved: number } | null = null;
  let tilt: { b: number; g: number } | null = null; // device orientation baseline

  function apply() {
    card!.style.setProperty('--rx', `${(-cur.y * MAX).toFixed(2)}deg`);
    card!.style.setProperty('--ry', `${(cur.x * MAX).toFixed(2)}deg`);
    card!.style.setProperty('--px', cur.x.toFixed(3));
    card!.style.setProperty('--py', cur.y.toFixed(3));
    card!.style.setProperty('--lift', cur.l.toFixed(3));
  }
  function loop(t: number) {
    // left alone for a while: a slow figure-of-eight sway, so the foil keeps catching the light
    if (!drag && performance.now() - lastInput > 2200 && !reduced) {
      tgt.x = Math.sin(t / 1900) * 0.45;
      tgt.y = Math.sin(t / 1300) * 0.25;
      tgt.l = 0.35;
    }
    const k = drag ? 0.35 : 0.12;
    cur.x += (tgt.x - cur.x) * k;
    cur.y += (tgt.y - cur.y) * k;
    cur.l += (tgt.l - cur.l) * 0.1;
    apply();
    raf = isOpen ? requestAnimationFrame(loop) : 0;
  }

  /* ---------- input ---------- */
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const aim = (cx: number, cy: number, reach = 1) => {
    const r = card!.getBoundingClientRect();
    tgt.x = clamp(((cx - (r.left + r.width / 2)) / (r.width / 2)) * reach);
    tgt.y = clamp(((cy - (r.top + r.height / 2)) / (r.height / 2)) * reach);
    tgt.l = 1;
    lastInput = performance.now();
  };
  // mouse: the card leans toward the pointer anywhere on the screen
  holo.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') aim(e.clientX, e.clientY, 0.9);
    else if (drag && e.pointerId === drag.id) {
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
      aim(e.clientX, e.clientY, 1.2);
    }
  });
  holo.addEventListener('pointerleave', () => { tgt.x = tgt.y = 0; tgt.l = 0; });
  // the card's own links (phone, email, résumé, socials) are just links: they never flip or drag it
  const onLink = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('a, button, [aria-disabled]');
  // touch / pen: drag to turn it, tap to flip
  card.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || onLink(e.target)) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: 0 };
    try { card.setPointerCapture(e.pointerId); } catch {}
    askForTilt();
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.moved < 8 && performance.now() - drag.t0 < 350;
    drag = null;
    lastTouchEnd = performance.now();
    if (tap) flip();
    lastInput = performance.now();
  };
  let lastTouchEnd = -1e9;
  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);
  // mouse: a click anywhere but a link flips it. Taps were handled above, so ignore the click a tap also fires
  card.addEventListener('click', (e) => {
    if (onLink(e.target) || performance.now() - lastTouchEnd < 600) return;
    flip();
  });
  // keyboard (and anyone): the flip control under the card
  const flipBtn = document.getElementById('hcFlip');
  flipBtn?.addEventListener('click', () => flip());

  const front = card.querySelector<HTMLElement>('.hc__front')!;
  const back = card.querySelector<HTMLElement>('.hc__back')!;
  /** the side facing away can't be clicked or tabbed into */
  function syncFaces() {
    const flipped = card!.classList.contains('flip');
    front.inert = flipped;
    back.inert = !flipped;
    flipBtn?.setAttribute('aria-label', flipped ? 'Flip the card back to the front' : 'Flip the card to see the back');
  }
  function flip() {
    card!.classList.toggle('flip');
    syncFaces();
  }
  syncFaces();

  // age, from the date of birth (kept current without a rebuild)
  card.querySelectorAll<HTMLElement>('[data-age]').forEach((el) => {
    const iso = el.dataset.age;
    const b = iso ? new Date(`${iso}T00:00:00`) : null;
    if (!b || Number.isNaN(b.getTime())) return;
    const now = new Date();
    let a = now.getFullYear() - b.getFullYear();
    if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
    el.textContent = String(a);
  });

  // phones: the card follows the phone's own tilt (iOS asks permission, on the first touch)
  const onOrient = (e: DeviceOrientationEvent) => {
    if (drag || e.beta == null || e.gamma == null) return;
    if (!tilt) tilt = { b: e.beta, g: e.gamma };
    tgt.x = clamp((e.gamma - tilt.g) / 25);
    tgt.y = clamp((e.beta - tilt.b) / 25);
    tgt.l = 0.8;
    lastInput = performance.now();
  };
  let asked = false;
  function askForTilt() {
    if (asked || reduced) return;
    asked = true;
    const DOE = (window as any).DeviceOrientationEvent;
    if (DOE?.requestPermission) DOE.requestPermission().then((s: string) => { if (s === 'granted') addEventListener('deviceorientation', onOrient); }).catch(() => {});
  }
  if (matchMedia('(pointer: coarse)').matches && !(window as any).DeviceOrientationEvent?.requestPermission) {
    addEventListener('deviceorientation', onOrient);
  }

  /* ---------- the layer ---------- */
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else trapFocus(holo, e);
  };
  function open() {
    if (isOpen) return;
    isOpen = true;
    opener = document.activeElement as HTMLElement;
    card!.classList.remove('flip');
    syncFaces();
    tilt = null;
    cur.x = cur.y = tgt.x = tgt.y = 0;
    holo!.hidden = false;
    requestAnimationFrame(() => holo!.classList.add('on'));
    lenisWasStopped = !!lenis?.isStopped;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey, true);
    lastInput = performance.now() - 1500; // start swaying soon if nothing touches it
    if (!raf) raf = requestAnimationFrame(loop);
    setTimeout(() => (flipBtn ?? closeBtn).focus({ preventScroll: true }), 80);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    holo!.classList.remove('on');
    document.removeEventListener('keydown', onKey, true);
    document.documentElement.style.overflow = '';
    if (!lenisWasStopped) lenis?.start();
    setTimeout(() => { if (!isOpen) holo!.hidden = true; }, 420);
    opener?.focus?.({ preventScroll: true });
  }
  openBtn.addEventListener('click', (e) => { e.preventDefault(); open(); });
  closeBtn.addEventListener('click', close);
  // a click on the dark around the card closes it
  holo.addEventListener('click', (e) => { if (e.target === holo || (e.target as HTMLElement).classList.contains('holo__stage')) close(); });
}
