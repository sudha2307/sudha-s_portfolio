import { startScroll, stopScroll } from './smooth';

/** sticky header gets a soft backing once the page scrolls */
export function initStickyHeader() {
  const hdr = document.getElementById('hdr');
  if (!hdr) return;
  const update = () => hdr.classList.toggle('stuck', scrollY > 8);
  update();
  addEventListener('scroll', update, { passive: true });
}

/** keep Tab inside an open layer */
export function trapFocus(layer: HTMLElement, e: KeyboardEvent) {
  if (e.key !== 'Tab') return;
  const items = [...layer.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,textarea,select,[tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

let closeMenuFn: (() => void) | null = null;
export const closeMenu = () => closeMenuFn?.();

export function initNavMenu() {
  const btn = document.getElementById('menuBtn');
  const menu = document.getElementById('navm');
  const close = document.getElementById('navmClose');
  if (!btn || !menu || !close) return;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') hide();
    else trapFocus(menu, e);
  };
  function show() {
    menu!.hidden = false;
    requestAnimationFrame(() => menu!.classList.add('open'));
    btn!.setAttribute('aria-expanded', 'true');
    stopScroll();
    document.addEventListener('keydown', onKey);
    close!.focus();
  }
  function hide(returnFocus = true) {
    if (menu!.hidden) return;
    menu!.classList.remove('open');
    btn!.setAttribute('aria-expanded', 'false');
    startScroll();
    document.removeEventListener('keydown', onKey);
    setTimeout(() => (menu!.hidden = true), 450);
    if (returnFocus) btn!.focus({ preventScroll: true });
  }
  closeMenuFn = () => hide(false);
  btn.addEventListener('click', show);
  close.addEventListener('click', () => hide());
}
