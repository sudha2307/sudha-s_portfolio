/**
 * Brass cursor (mouse / trackpad only): the dot sits exactly on the pointer, the ring eases after it.
 * Over anything clickable the ring grows and glows; over a door or a text field it steps aside.
 * The animation loop only runs while the ring is still catching up, so a resting cursor costs nothing.
 */
const INTERACTIVE = 'a, button, input[type="radio"], input[type="checkbox"], label, select, summary, [role="button"], [role="switch"], .cursor-pointer, .cord__hit';
const STEP_ASIDE = '.doorway, input:not([type="radio"]):not([type="checkbox"]), textarea, [contenteditable="true"]';

export function initCursor() {
  const el = document.getElementById('cursor');
  if (!el) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const dot = el.querySelector<HTMLElement>('.cur__dot')!;
  const ring = el.querySelector<HTMLElement>('.cur__ring')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let tx = -100, ty = -100, cx = -100, cy = -100, raf = 0, on = false;

  const place = (node: HTMLElement, x: number, y: number) => { node.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
  function loop() {
    // the ring follows with a 0.22 ease per frame: fluid, never sluggish
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    if (Math.abs(tx - cx) < 0.1 && Math.abs(ty - cy) < 0.1) { cx = tx; cy = ty; }
    place(ring, cx, cy);
    raf = cx !== tx || cy !== ty ? requestAnimationFrame(loop) : 0;
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX;
    ty = e.clientY;
    if (!el.classList.contains('show')) { cx = tx; cy = ty; place(ring, cx, cy); el.classList.add('show'); }
    place(dot, tx, ty);
    if (reduced) { cx = tx; cy = ty; place(ring, cx, cy); }
    else if (!raf) raf = requestAnimationFrame(loop);

    const t = e.target as Element | null;
    el.classList.toggle('away', !!t?.closest?.(STEP_ASIDE));
    el.classList.toggle('hover', !!t?.closest?.(INTERACTIVE));
  };
  const hide = () => el.classList.remove('show', 'down');
  const down = () => el.classList.add('down');
  const up = () => el.classList.remove('down');
  // leaving the window, or moving into a room's frame (which draws its own cursor)
  const out = (e: PointerEvent) => { if (!e.relatedTarget) hide(); };

  function enable() {
    if (on) return;
    on = true;
    document.documentElement.classList.add('cursor-on');
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', down, { passive: true });
    addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointerout', out, { passive: true });
    addEventListener('blur', hide);
  }
  function disable() {
    if (!on) return;
    on = false;
    hide();
    document.documentElement.classList.remove('cursor-on');
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerdown', down);
    removeEventListener('pointerup', up);
    document.removeEventListener('pointerout', out);
    removeEventListener('blur', hide);
    cancelAnimationFrame(raf);
    raf = 0;
  }
  // only for a mouse or trackpad; follows the device if that changes (a tablet with a keyboard dock, say)
  fine.matches ? enable() : disable();
  fine.addEventListener?.('change', (e) => (e.matches ? enable() : disable()));
}
