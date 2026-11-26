/**
 * A door's page ("room"). It runs two ways:
 *  - inside the home page (?embed): preloaded while you stand at the doors, then shown when you walk through.
 *    It talks to the home page with postMessage: the home page says enter / exit / reset and the light/dark
 *    mode; the room asks to close, or to go somewhere (a link in its header or footer).
 *  - on its own, when someone opens /web-developer/ etc. directly: an ordinary page.
 */
import { lenis } from './smooth';

export const EMBED = new URLSearchParams(location.search).has('embed');

const root = document.documentElement;

/** tell the home page (embedded rooms only) */
export function toHome(msg: { wall: 'close' } | { wall: 'go'; to: string }) {
  try { parent.postMessage(msg, location.origin); } catch {}
}

export function initRoom() {
  if (!document.body.classList.contains('is-room')) return;

  // "Back to the doors"
  document.querySelectorAll<HTMLAnchorElement>('[data-back]').forEach((a) =>
    a.addEventListener('click', (e) => {
      if (!EMBED) return; // a normal link to /#works
      e.preventDefault();
      toHome({ wall: 'close' });
    }),
  );

  if (!EMBED) {
    // visited directly: the content rises in as the page opens
    const enter = () => root.classList.add('entered');
    if (document.body.classList.contains('ready')) enter();
    else addEventListener('intro:ready', enter, { once: true });
    return;
  }

  // embedded: wait for the home page's cue
  lenis?.stop();
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== parent || !e.data) return;
    const { wall, mode } = e.data as { wall?: string; mode?: string };
    if (wall === 'mode') {
      if (mode === 'dark') root.dataset.mode = 'dark';
      else delete root.dataset.mode;
    } else if (wall === 'enter') {
      root.classList.remove('leaving');
      lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
      lenis?.start();
      requestAnimationFrame(() => root.classList.add('entered'));
      dispatchEvent(new Event('room:enter'));
    } else if (wall === 'exit') {
      root.classList.add('leaving');
      root.classList.remove('entered');
      lenis?.stop();
      dispatchEvent(new Event('room:exit'));
    } else if (wall === 'reset') {
      root.classList.remove('leaving', 'entered');
      lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
      dispatchEvent(new Event('room:reset'));
    }
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toHome({ wall: 'close' }); });
}
