/**
 * The opening: the doors' colours stack up as the page actually loads (fonts first, then images; the
 * counter never runs ahead of what has really arrived), then they slide apart and the hero plays in.
 * Whatever happens, the site always opens: any error, or an intro still running after 9 s, lets you in.
 * Pages without the loader (the rooms) and links straight to a section (#works, #about, #contact) skip it.
 */
import { startScroll, stopScroll } from './smooth';

/** calls `open` exactly once, when the page should become visible and play its entrance */
export function runLoader(open: () => void) {
  const loader = document.getElementById('loader');
  if (!loader) return open();

  if (['#works', '#about', '#contact', '#skills', '#certifications', '#connect'].includes(location.hash)) {
    loader.remove();
    return open();
  }

  stopScroll();
  let finished = false;
  const letIn = () => {
    if (finished) return;
    finished = true;
    loader.remove();
    startScroll();
  };
  setTimeout(() => { letIn(); open(); }, 9000);

  try {
    const num = document.getElementById('ldCount')!;
    const pills = [...loader.querySelectorAll<HTMLElement>('.ld__pill')];
    const n = pills.length;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    let ready = 0.55;
    document.fonts?.ready.then(() => { ready = Math.max(ready, 0.85); });
    const loaded = () => { ready = 1; };
    if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded, { once: true });
    setTimeout(loaded, 5000); // never keep anyone waiting long

    const paint = (p: number) => {
      loader.style.setProperty('--p', p.toFixed(3));
      pills.forEach((el, k) => el.classList.toggle('on', p >= k / n + 0.02 || p >= 1));
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
    };

    const finish = () => {
      loader.classList.add('out');                 // the colours slide away and the curtain lifts
      setTimeout(open, 260);                       // the hero plays its entrance as it's uncovered
      setTimeout(letIn, 1250);
    };

    if (reduced) { paint(1); setTimeout(finish, 500); return; }

    const FILL = 1600;
    let t0: number | null = null, shown = 0;
    const tick = (now: number) => {
      try {
        if (t0 === null) t0 = now;
        const want = Math.min(ease(Math.min(1, (now - t0) / FILL)), ready);
        shown += (want - shown) * 0.18;
        if (want - shown < 0.002) shown = want;
        paint(shown);
        if (shown < 1) requestAnimationFrame(tick);
        else setTimeout(finish, 520);             // the last colour lands, then it opens
      } catch { letIn(); open(); }
    };
    requestAnimationFrame(tick);
  } catch {
    letIn();
    open();
  }
}
