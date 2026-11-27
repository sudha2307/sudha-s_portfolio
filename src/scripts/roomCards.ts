/**
 * The project cards on a door's page:
 *  - cards rise in once (.seen) and play only while on screen (.on)
 *  - stacking: as the next card slides over, the one beneath settles back and dims
 *  - screen recordings play only while visible; a set of screen-sized screenshots plays as a slideshow
 *  - a full-page screenshot scrolls with the page: its card stays pinned a while longer, and as you keep
 *    scrolling, the website travels top to bottom on the monitor (and back, scrolling up)
 *  - inside the home page, nothing plays until you've walked in (room:enter / room:exit)
 */
import { EMBED } from './room';

export function initRoomCards() {
  const stack = document.getElementById('stack');
  if (!stack) return;
  const cards = [...stack.querySelectorAll<HTMLElement>('.card')];
  if (!cards.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let live = !EMBED;

  /* a recording's screen takes the recording's own shape, so nothing is cropped or letterboxed */
  cards.forEach((c) => {
    const v = c.querySelector<HTMLVideoElement>('.mon__screen video');
    if (!v) return;
    const set = () => { if (v.videoWidth) v.parentElement!.style.setProperty('--ar', `${v.videoWidth} / ${v.videoHeight}`); };
    v.readyState >= 1 ? set() : v.addEventListener('loadedmetadata', set, { once: true });
  });

  /* full-page screenshots scroll with the page. The spacer after the card is the extra scroll it stays pinned
     for (HOLD_PER_PX of page scroll per px of screenshot), and the marker before it shows how far into that we are.
     (A spacer, not a bigger margin: a pinned card's own margin eats into the room it has to stay pinned.) */
  /* A site can have several pages (‹ › on the screen): all of them follow the same scroll progress, each over its
     own length, so switching lands at the same point of the journey. The first page sets how long the card pins. */
  const HOLD_PER_PX = 0.6;
  type Shot = { c: HTMLElement; imgs: HTMLImageElement[]; scr: HTMLElement; mark: HTMLElement; hold: number };
  const shots: Shot[] = cards.flatMap((c) => {
    const imgs = [...c.querySelectorAll<HTMLImageElement>('.mon__screen img.page')];
    const scr = c.querySelector<HTMLElement>('.mon__screen');
    const mark = c.previousElementSibling as HTMLElement | null;
    const spacer = c.nextElementSibling as HTMLElement | null;
    if (!imgs.length || !scr || !mark?.classList.contains('card__mark') || !spacer?.classList.contains('card__hold')) return [];
    const s: Shot = { c, imgs, scr, mark, hold: 0 };
    const measure = () => {
      s.hold = Math.round(Math.max(0, imgs[0].offsetHeight - scr.clientHeight) * HOLD_PER_PX);
      spacer.style.height = `${s.hold}px`;
      paint(s);
    };
    imgs[0].complete && imgs[0].naturalWidth ? measure() : imgs[0].addEventListener('load', measure, { once: true });
    imgs.slice(1).forEach((im) => im.addEventListener('load', () => paint(s), { once: true }));
    addEventListener('resize', measure);
    return [s];
  });

  /* ‹ › : next / previous page of a site (monitor) or screen of an app (phone), wrapping round */
  cards.forEach((c) => {
    const scr = c.querySelector<HTMLElement>('.mon__screen, .phone__screen');
    const imgs = scr ? [...scr.querySelectorAll<HTMLImageElement>('img.page')] : [];
    if (imgs.length < 2) return;
    const name = scr!.querySelector<HTMLElement>('.pg__name');
    const shot = shots.find((x) => x.c === c);
    let k = 0;
    scr!.querySelectorAll<HTMLButtonElement>('.pg').forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      k = (k + Number(b.dataset.pg) + imgs.length) % imgs.length;
      imgs.forEach((im, j) => im.classList.toggle('on', j === k));
      if (name) name.innerHTML = `<b>${k + 1}/${imgs.length}</b>${imgs[k].dataset.name ?? ''}`;
      if (shot) paint(shot);
    }));
  });
  /* "Read more": shown only when this screen cuts the card's words short (clamped lines, a hidden paragraph,
     tags or stack). Open, the card lets go of its pinned spot and grows to show everything. */
  const mores = cards.flatMap((c) => {
    const btn = c.querySelector<HTMLButtonElement>('.more');
    return btn ? [{ c, btn, label: btn.querySelector('span')! }] : [];
  });
  const cut = (c: HTMLElement) => {
    const parts = [...c.querySelectorAll<HTMLElement>('.desc p, .card__info > .tags, .card__info > .stk')];
    return parts.some((el) => getComputedStyle(el).display === 'none' || el.scrollHeight > el.clientHeight + 1);
  };
  const checkMore = () => mores.forEach((m) => { if (!m.c.classList.contains('open')) m.btn.hidden = !cut(m.c); });
  mores.forEach((m) => m.btn.addEventListener('click', () => {
    const open = m.c.classList.toggle('open');
    m.btn.setAttribute('aria-expanded', String(open));
    m.label.textContent = open ? 'Show less' : 'Read more';
    if (!open) {
      // closing: bring the card back to where it pins, so you're not left looking at the card below
      const r = m.c.getBoundingClientRect(), pinAt = parseFloat(getComputedStyle(m.c).top) || 0;
      if (r.top < pinAt - 1) scrollBy(0, r.top - pinAt);
    }
    dispatchEvent(new Event('resize'));
  }));
  checkMore();
  addEventListener('resize', () => requestAnimationFrame(checkMore));
  document.fonts?.ready.then(checkMore);

  function paint(s: Shot) {
    if (!s.hold) return;
    const pinAt = parseFloat(getComputedStyle(s.c).top) || 0;
    const p = Math.min(1, Math.max(0, (pinAt - s.mark.getBoundingClientRect().top) / s.hold));
    const h = s.scr.clientHeight;
    for (const im of s.imgs) {
      const dist = Math.max(0, im.offsetHeight - h);
      im.style.transform = `translate3d(0,${(-p * dist).toFixed(1)}px,0)`;
    }
  }
  let shotTick = false;
  const paintShots = () => { shotTick = false; shots.forEach(paint); };

  /* screen-sized screenshots: a slideshow that moves on every few seconds while its card is in view */
  const HOLD = 3200; // ms per slide
  type Show = { c: HTMLElement; imgs: HTMLImageElement[]; dots: HTMLElement[]; k: number; t: number };
  const shows: Show[] = cards.flatMap((c) => {
    const imgs = [...c.querySelectorAll<HTMLImageElement>('.mon__screen img.slide')];
    return imgs.length > 1 ? [{ c, imgs, dots: [...c.querySelectorAll<HTMLElement>('.slide__dots i')], k: 0, t: 0 }] : [];
  });
  const showSlide = (s: Show, k: number) => {
    s.k = k; s.t = 0;
    s.imgs.forEach((im, j) => im.classList.toggle('on', j === k));
    s.dots.forEach((d, j) => d.classList.toggle('on', j === k));
  };

  /* a screen that has been completely out of sight (scrolled away or covered by the next card) starts over */
  const screens = cards.map((c) => ({
    c,
    scr: c.querySelector<HTMLElement>('.phone__screen, .mon__screen')!,
    v: c.querySelector<HTMLVideoElement>('video'),
    sh: shows.find((x) => x.c === c),
    hidden: true,
  }));
  const restart = (o: (typeof screens)[number]) => {
    if (o.v) { try { o.v.currentTime = 0; } catch {} }
    if (o.sh && o.sh.k) showSlide(o.sh, 0);
  };
  function checkHidden() {
    screens.forEach((o, i) => {
      if (!o.scr) return;
      const r = o.scr.getBoundingClientRect();
      let hidden = r.bottom <= 0 || r.top >= innerHeight;
      if (!hidden) {
        for (let k = i + 1; k < cards.length; k++) {
          const n = cards[k].getBoundingClientRect();
          if (n.top <= r.top + 1 && n.bottom >= r.bottom - 1) { hidden = true; break; }
        }
      }
      if (hidden && !o.hidden) restart(o);
      o.hidden = hidden;
      if (o.v) { if (hidden || !live) o.v.pause(); else if (o.c.classList.contains('on')) o.v.play().catch(() => {}); }
      if (o.sh) o.sh.t = hidden ? -1 : Math.max(0, o.sh.t);
    });
  }

  let lastT = 0;
  function run(t: number) {
    const dt = Math.min(64, t - (lastT || t));
    lastT = t;
    if (live && !reduced) {
      for (const s of shows) {
        if (s.t < 0 || !s.c.classList.contains('on')) continue;
        if ((s.t += dt) >= HOLD) showSlide(s, (s.k + 1) % s.imgs.length);
      }
    }
    requestAnimationFrame(run);
  }
  if (shows.length) requestAnimationFrame(run);

  /* rise in once; play only what's on screen */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const c = e.target as HTMLElement;
    c.classList.toggle('on', e.isIntersecting);
    if (e.isIntersecting && live) c.classList.add('seen');
    const v = c.querySelector('video');
    if (v) { if (e.isIntersecting && live) v.play().catch(() => {}); else v.pause(); }
  }), { threshold: 0.25 });
  cards.forEach((c) => io.observe(c));

  /* stacking: the card beneath settles back a little as the next one slides over it */
  let ticking = false;
  function stackFx() {
    ticking = false;
    cards.forEach((c, i) => {
      const next = cards[i + 1];
      let p = 0;
      if (next) {
        const top = parseFloat(getComputedStyle(c).top), h = c.offsetHeight;
        p = Math.min(1, Math.max(0, (top + h - next.getBoundingClientRect().top) / h));
      }
      c.style.transform = p ? `scale(${(1 - p * 0.06).toFixed(4)})` : '';
      (c.lastElementChild as HTMLElement).style.opacity = (p * 0.28).toFixed(3);
    });
  }
  const onScroll = () => {
    checkHidden();
    if (shots.length && !shotTick) { shotTick = true; requestAnimationFrame(paintShots); }
    if (!reduced && !ticking) { ticking = true; requestAnimationFrame(stackFx); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* embedded in the home page: come alive once you've walked in, go quiet when you leave */
  if (EMBED) {
    let t = 0;
    addEventListener('room:enter', () => {
      screens.forEach((o) => { restart(o); o.v?.pause(); });
      clearTimeout(t);
      t = window.setTimeout(() => {
        live = true;
        cards.forEach((c) => { if (c.classList.contains('on')) c.classList.add('seen'); });
        checkHidden();
      }, 650);
    });
    addEventListener('room:exit', () => {
      clearTimeout(t);
      live = false;
      document.querySelectorAll('video').forEach((v) => v.pause());
    });
    addEventListener('room:reset', () => cards.forEach((c) => c.classList.remove('seen')));
  }
}
