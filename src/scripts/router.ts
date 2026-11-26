import { doors, site } from '../data/site';
import { closeMenu } from './header';
import { EMBED, toHome } from './room';
import { lenis, scrollToTarget } from './smooth';

/** pluggable handlers: later phases replace these (door walk-through, contact modal) */
export const handlers = {
  door: (i: number) => { location.href = `/${doors[i].slug}/`; },
  contact: () => { location.href = `mailto:${site.email}?subject=${encodeURIComponent('Project enquiry')}`; },
};

const isHome = () => !!document.getElementById('home');

export function goTo(id: string) {
  if (id === 'home' && isHome()) return scrollToTarget(0);
  const el = document.getElementById(id);
  if (el) return scrollToTarget(el);
  location.href = id === 'home' ? '/' : `/#${id}`;
}

export function initRouter() {
  document.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-go],[data-door],[data-contact],[data-top]');
    if (!t) return;
    e.preventDefault();
    closeMenu();
    if (t.dataset.top !== undefined) return scrollToTarget(0);
    // a room shown inside the home page hands its links to the home page
    if (EMBED) {
      const to = t.dataset.go ?? (t.dataset.door !== undefined ? `door:${t.dataset.door}` : 'contact');
      return toHome({ wall: 'go', to });
    }
    if (t.dataset.go !== undefined) goTo(t.dataset.go);
    else if (t.dataset.door !== undefined) handlers.door(+t.dataset.door);
    else handlers.contact();
  });

  // arriving at /#about etc. from a link: land exactly on that section. The browser's own scroll restoration
  // and the smooth scroller can race each other here, so take control, jump, and check again over the next
  // frames, unless the visitor has already started scrolling by themselves.
  const hash = location.hash.slice(1);
  if (hash && hash !== 'contact' && document.getElementById(hash)) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    let touched = false;
    const mine = () => (touched = true);
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, mine, { once: true, passive: true });
    const jump = () => {
      const el = document.getElementById(hash);
      if (!el || touched) return;
      if (Math.abs(el.getBoundingClientRect().top) < 2) return;
      lenis?.resize();
      scrollToTarget(el, { immediate: true });
    };
    const settle = () => {
      jump();
      requestAnimationFrame(() => requestAnimationFrame(jump));
      setTimeout(jump, 350);
      setTimeout(jump, 900);
    };
    document.readyState === 'complete' ? settle() : addEventListener('load', settle, { once: true });
  }
}
