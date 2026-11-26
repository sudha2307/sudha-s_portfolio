/**
 * Doors: hovering opens a door slightly and describes the work behind it on the wall beside it;
 * clicking swings it open and goes through (Phase 5 turns that into the full walk-through).
 * On phones the wall pins while you scroll, and each stretch of scrolling or a sideways swipe
 * moves one door along.
 */
import { doors as DATA } from '../data/site';
import { handlers } from './router';
import { lenis, scrollToTarget } from './smooth';
import { Spring } from './spring';

const ANG = 70; // degrees, fully open

export function initDoors() {
  const found = document.getElementById('works');
  if (!found) return;
  const sec: HTMLElement = found;
  const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = sec) => root.querySelector(sel) as T;
  const units = [...sec.querySelectorAll<HTMLElement>('.unit')];
  const n = units.length;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const MOB = matchMedia('(max-width: 639.98px)');
  let busy = false;

  /* ---------- each door swings on a spring ---------- */
  const active = new Set<number>();
  let raf = 0, last = 0;
  const state = units.map((u) => {
    const door = $('.door', u);
    const s = new Spring(0, 120, 14);
    const paint = () => {
      const o = Math.max(0, s.value); // the frame's door stop: it never swings outward
      door.style.transform = `rotateY(${(o * ANG).toFixed(2)}deg)`;
      u.style.setProperty('--o', o.toFixed(4));
    };
    return { u, door, s, paint, way: $<HTMLAnchorElement>('.doorway', u) };
  });
  function tick(now: number) {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    for (const i of active) {
      const d = state[i];
      if (!d.s.step(dt)) active.delete(i);
      d.paint();
    }
    raf = active.size ? requestAnimationFrame(tick) : 0;
  }
  const swing = (i: number, to: number, opts: { tension?: number; friction?: number } = {}) => {
    const d = state[i];
    d.s.target = to;
    if (opts.tension) d.s.tension = opts.tension;
    if (opts.friction) d.s.friction = opts.friction;
    if (reduced) { d.s.value = to; d.s.velocity = 0; d.paint(); return; }
    active.add(i);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };

  /* ---------- the doors appear as the wall scrolls into view ---------- */
  if ('IntersectionObserver' in window && !reduced) {
    sec.classList.add('pre');
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        sec.classList.add('in');
        requestAnimationFrame(() => sec.classList.remove('pre'));
        io.disconnect();
      }
    }, { threshold: 0.18 });
    io.observe(sec);
  }

  /* ---------- the info panel ---------- */
  const dinfo = $('#dinfo');
  const wallEl = $('.doors__wall');
  const setInfo = (i: number) => {
    const d = DATA[i];
    $('.dinfo__h', dinfo).textContent = d.title;
    $('.dinfo__t', dinfo).textContent = d.tagline;
    $('.dinfo__p', dinfo).replaceChildren(...d.points.map((p) => Object.assign(document.createElement('li'), { textContent: p })));
  };

  /* ---------- desktop: hover ---------- */
  let clearHover = () => {};
  if (canHover) {
    // "Click to enter" badge that rides on the pointer
    const badge = $('#doorCursor');
    let over = false;
    const place = (e: PointerEvent) => { badge.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`; };
    addEventListener('pointermove', (e) => { if (over) place(e); }, { passive: true });

    let activeDoor = -1, token = 0, px = -1, py = -1;

    /** where the description goes: centred over the doors that fade back */
    const spaceFor = (i: number) => {
      const rects = units.map((u) => u.getBoundingClientRect());
      const others = n === 3 ? (i === 0 ? [1, 2] : i === 2 ? [0, 1] : [2]) : units.map((_, k) => k).filter((k) => k !== i);
      return { left: Math.min(...others.map((k) => rects[k].left)), right: Math.max(...others.map((k) => rects[k].right)), door: rects[i] };
    };

    const show = (i: number) => {
      const my = ++token;
      units.forEach((u, k) => u.classList.toggle('on', k === i));
      sec.classList.add('focus');
      state.forEach((_, k) => swing(k, k === i ? 0.1 : 0, { tension: 120, friction: 14 }));
      over = true;
      badge.classList.add('on');
      const placeInfo = () => {
        if (my !== token || activeDoor !== i) return; // something newer happened
        setInfo(i);
        const wr = wallEl.getBoundingClientRect();
        const { left, right, door } = spaceFor(i);
        const w = Math.min(right - left, 22 * parseFloat(getComputedStyle(document.documentElement).fontSize));
        dinfo.style.width = `${w}px`;
        dinfo.style.left = `${left - wr.left + (right - left - w) / 2}px`;
        dinfo.style.top = `${door.top - wr.top + door.height * 0.5 - dinfo.offsetHeight / 2}px`;
        dinfo.classList.add('on');
      };
      if (dinfo.classList.contains('on')) { dinfo.classList.remove('on'); setTimeout(placeInfo, 130); }
      else placeInfo();
    };
    const hide = () => {
      token++;
      sec.classList.remove('focus');
      units.forEach((u) => u.classList.remove('on'));
      dinfo.classList.remove('on');
      state.forEach((_, k) => swing(k, 0));
      over = false;
      badge.classList.remove('on');
    };
    const set = (i: number) => {
      if (busy) i = -1;
      if (i === activeDoor) return;
      activeDoor = i;
      i < 0 ? hide() : show(i);
    };
    clearHover = () => set(-1);
    // one source of truth: whichever door is under the pointer right now
    const under = (el: Element | null) => {
      const w = el?.closest?.('.doorway');
      return w ? units.findIndex((u) => u.contains(w)) : -1;
    };
    addEventListener('pointermove', (e) => {
      px = e.clientX; py = e.clientY;
      if (e.pointerType === 'mouse') set(under(e.target as Element));
    }, { passive: true });
    addEventListener('scroll', () => { if (px >= 0) set(under(document.elementFromPoint(px, py))); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => set(-1));
    addEventListener('blur', () => set(-1));
    state.forEach(({ way }, i) => {
      way.addEventListener('pointerenter', (e) => place(e));
      way.addEventListener('focus', () => { if (way.matches(':focus-visible')) set(i); });
      way.addEventListener('blur', () => { if (px < 0 || under(document.elementFromPoint(px, py)) !== i) set(-1); });
    });
  }

  /* ---------- the rooms: each door's page, preloaded in this page while you stand at the doors ----------
     Walking through reveals that same live page, so there's no reload and no blank frame; the address bar
     still reads /web-developer/ etc., and Back walks you out again. */
  const wallv = document.createElement('div');
  wallv.className = 'wallv';
  document.body.append(wallv);
  const frames: (HTMLIFrameElement | undefined)[] = [];
  const ready: boolean[] = [];
  let curRoom = -1, inRoom = false, pushed = false;
  const HOME_TITLE = document.title;
  const post = (i: number, msg: object) => { try { frames[i]?.contentWindow?.postMessage(msg, location.origin); } catch {} };
  const modeNow = () => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light');

  /** load a room into the page; resolves once it has loaded */
  const loading: (Promise<void> | undefined)[] = [];
  function loadRoom(i: number) {
    if (loading[i]) return loading[i];
    const f = document.createElement('iframe');
    f.src = `${state[i].way.pathname}?embed`;
    f.title = DATA[i].title;
    f.tabIndex = -1;
    f.setAttribute('aria-hidden', 'true');
    loading[i] = new Promise<void>((res) => {
      f.addEventListener('load', () => { ready[i] = true; post(i, { wall: 'mode', mode: modeNow() }); res(); }, { once: true });
      setTimeout(res, 8000); // never hold up the queue on a slow room
    });
    frames[i] = f;
    wallv.append(f);
    return loading[i];
  }
  /* preload the rooms gently, so a click never waits but the page's own start is never slowed:
     only once the page has opened and the doors are actually on screen, one room at a time,
     each when the browser is idle */
  const idle = () => new Promise<void>((res) =>
    'requestIdleCallback' in window ? requestIdleCallback(() => res(), { timeout: 2000 }) : setTimeout(res, 300));
  const preloadAll = async () => {
    for (let k = 0; k < state.length; k++) { await idle(); await loadRoom(k); }
  };
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect();
      const go = () => setTimeout(preloadAll, 400);
      document.body.classList.contains('ready') ? go() : addEventListener('intro:ready', go, { once: true });
    }, { threshold: 0.15 });
    near.observe(sec);
  }
  state.forEach(({ way }, i) => {
    way.addEventListener('pointerenter', () => loadRoom(i));
    way.addEventListener('focus', () => loadRoom(i));
  });
  // keep the rooms' light/dark in step with the cord
  new MutationObserver(() => frames.forEach((_, k) => post(k, { wall: 'mode', mode: modeNow() })))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });

  /* freeze scrolling without touching layout while walking */
  const swallow = (e: Event) => e.preventDefault();
  const keysStop = (e: KeyboardEvent) => {
    if (!inRoom && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) e.preventDefault();
  };
  function holdScroll(on: boolean) {
    if (on) {
      lenis?.stop();
      addEventListener('wheel', swallow, { passive: false });
      addEventListener('touchmove', swallow, { passive: false });
      addEventListener('keydown', keysStop);
    } else {
      lenis?.start();
      removeEventListener('wheel', swallow);
      removeEventListener('touchmove', swallow);
      removeEventListener('keydown', keysStop);
    }
  }
  const chrome = (away: boolean) => {
    document.getElementById('hdr')?.classList.toggle('away', away);
    document.getElementById('cord')?.classList.toggle('away', away);
  };

  /* ---------- click: press the lever, swing the door open, walk through ---------- */
  function enter(i: number) {
    if (busy) return;
    loadRoom(i);
    clearHover();
    busy = true;
    const d = state[i];
    state.forEach((_, k) => { if (k !== i) swing(k, 0); });
    d.u.classList.add('press');
    setTimeout(() => d.u.classList.remove('press'), 380);
    setTimeout(() => swing(i, 1, { tension: 90, friction: 16 }), reduced ? 0 : 170);
    setTimeout(() => through(i), reduced ? 0 : 760);
  }

  let walkRaf = 0;
  const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  /** the whole wall scales up around the lit gap beside the open door until the room fills the screen */
  function through(i: number) {
    const u = units[i];
    const r = $('.opening', u).getBoundingClientRect();
    const dr = $('.door', u).getBoundingClientRect();
    const gapL = Math.min(Math.max(dr.right, r.left), r.right - 6);
    const gw = Math.max(r.right - gapL, 10), gh = r.height;
    const cx = (gapL + r.right) / 2, cy = r.top + gh * 0.5;
    const sEnd = Math.min(60, Math.max(innerWidth / gw, innerHeight / gh) * 1.15);
    const tx = innerWidth / 2 - cx, ty = innerHeight / 2 - cy;
    const sr = sec.getBoundingClientRect();

    holdScroll(true);
    chrome(true);
    sec.style.transformOrigin = `${cx - sr.left}px ${cy - sr.top}px`;
    sec.classList.add('through');

    const zoomOf = (e: number) => Math.exp(Math.log(sEnd) * e); // an even speed of approach
    const t0 = performance.now(), D = reduced ? 1 : 1500;
    let handed = false;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / D), e = easeInOut(p), sc = zoomOf(e);
      const f = Math.min(1, e * 1.6); // bring the doorway to the centre early on
      sec.style.transform = `translate(${tx * f}px, ${ty * f}px) scale(${sc})`;
      // the moment the room's colour covers the screen, the room takes over: no waiting in the blank
      if (!handed && (sc >= sEnd / 1.15 || p >= 1)) { handed = true; handoff(i); }
      if (p < 1) walkRaf = requestAnimationFrame(step);
    };
    walkRaf = requestAnimationFrame(step);
  }

  function handoff(i: number) {
    const go = () => {
      if (ready[i]) {
        curRoom = i;
        frames.forEach((f, k) => f?.classList.toggle('cur', k === i));
        frames[i]!.removeAttribute('aria-hidden');
        frames[i]!.tabIndex = 0;
        wallv.classList.add('on', 'live');
        inRoom = true;
        try { history.pushState({ wall: i }, '', state[i].way.pathname); pushed = true; } catch { pushed = false; }
        document.title = `${DATA[i].title} — Sudhakar M`;
        post(i, { wall: 'enter' });
        try { frames[i]!.contentWindow?.focus(); } catch {}
      } else {
        // the room hasn't loaded (slow network): carry on to it as a normal page, from the same colour
        location.href = state[i].way.pathname;
      }
    };
    // if the room is still loading, give it a moment while the screen is all room colour
    if (ready[i]) go();
    else { const t0 = performance.now(); const wait = () => (ready[i] || performance.now() - t0 > 2500 ? go() : setTimeout(wait, 80)); wait(); }
  }

  /** leaving the room: its content sinks, you back out of the doorway, the door swings shut */
  let afterLeave: (() => void) | null = null;
  function leave() {
    if (!inRoom) return;
    inRoom = false;
    const i = curRoom;
    wallv.classList.remove('live');
    document.title = HOME_TITLE;
    post(i, { wall: 'exit' });
    setTimeout(() => {
      wallv.classList.remove('on');
      setTimeout(() => {
        cancelAnimationFrame(walkRaf);
        const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/.exec(sec.style.transform);
        const X = m ? +m[1] : 0, Y = m ? +m[2] : 0, S = m ? +m[3] : 1;
        const t0 = performance.now(), D = reduced ? 1 : 1300;
        const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / D), e = easeOut(p);
          sec.style.transform = `translate(${X * (1 - e)}px, ${Y * (1 - e)}px) scale(${Math.exp(Math.log(S) * (1 - e))})`;
          if (p < 1) { walkRaf = requestAnimationFrame(step); return; }
          sec.style.transform = '';
          sec.style.transformOrigin = '';
          sec.classList.remove('through');
          swing(i, 0, { tension: 120, friction: 14 });
          chrome(false);
          holdScroll(false);
          frames[i]!.setAttribute('aria-hidden', 'true');
          frames[i]!.tabIndex = -1;
          post(i, { wall: 'reset' });
          busy = false;
          state[i].way.focus({ preventScroll: true });
          if (afterLeave) { const f = afterLeave; afterLeave = null; setTimeout(f, 60); }
        };
        walkRaf = requestAnimationFrame(step);
      }, reduced ? 0 : 360);
    }, reduced ? 0 : 520);
  }
  const close = () => { if (pushed) { pushed = false; history.back(); } else leave(); };

  // messages from the room: its back button, or a link in its header / footer
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || curRoom < 0 || e.source !== frames[curRoom]?.contentWindow || !e.data) return;
    const data = e.data as { wall?: string; to?: string };
    if (data.wall === 'go') {
      const to = String(data.to || '');
      if (to === 'contact') { handlers.contact(); return; } // the request form opens right over the room
      const n = to.startsWith('door:') ? +to.slice(5) : -1;
      if (n === curRoom) return;
      afterLeave = () => { if (n >= 0) handlers.door(n); else scrollToTarget(document.getElementById(to) ?? 0); };
    } else if (data.wall !== 'close') return;
    close();
  });
  addEventListener('popstate', () => { if (inRoom && !(history.state && 'wall' in history.state)) { pushed = false; leave(); } });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && inRoom && document.getElementById('navm')?.hidden !== false) close();
  });

  state.forEach(({ way }, i) => {
    way.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let "open in new tab" work
      e.preventDefault();
      enter(i);
    });
  });

  // back from a room's page with the browser's Back button (page restored from cache): reset the wall
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    cancelAnimationFrame(walkRaf);
    busy = false;
    inRoom = false;
    sec.classList.remove('through', 'focus');
    sec.style.transform = sec.style.transformOrigin = '';
    wallv.classList.remove('on', 'live');
    chrome(false);
    holdScroll(false);
    state.forEach((d) => { d.s.value = d.s.target = 0; d.s.velocity = 0; d.paint(); d.u.classList.remove('on', 'press'); });
    dinfo.classList.remove('on');
  });

  /* ---------- nav / footer links to a door: go to the wall, face that door, open it ---------- */
  handlers.door = (i: number) => {
    const top = MOB.matches ? mobY(i) : sec.getBoundingClientRect().top + scrollY;
    const far = Math.abs(scrollY - top) > 4;
    if (far) scrollToTarget(top);
    const t0 = performance.now();
    const settle = () => {
      if (Math.abs(scrollY - top) > 24 && performance.now() - t0 < 1800) return requestAnimationFrame(settle);
      setTimeout(() => enter(i), far ? 250 : 0);
    };
    requestAnimationFrame(settle);
  };

  /* ---------- phones: the pinned walk along the wall ---------- */
  const row = $('.doors__row');
  const pin = $('.doors__pin');
  const dots = [...sec.querySelectorAll('.doors__dots i')];
  const span = () => Math.max(1, sec.offsetHeight - innerHeight);
  const mobY = (i: number) => sec.getBoundingClientRect().top + scrollY + (Math.min(n - 1, Math.max(0, i)) / (n - 1)) * span();
  const progress = () => Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / span()));
  // scroll progress → a door position that rests on each door and glides between them
  const dwell = (f: number) => {
    const i = Math.floor(f), t = f - i, u = Math.min(1, Math.max(0, (t - 0.2) / 0.6));
    return i + u * u * (3 - 2 * u);
  };
  const target = () => dwell(progress() * (n - 1));
  let cur = 0, mRaf = 0, mLast = 0, shown = -1, settleT = 0, swipeLock = 0;

  function mShow(i: number) {
    if (i === shown) return;
    shown = i;
    setInfo(i);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    dinfo.getAnimations().forEach((a) => a.cancel());
    if (!reduced) dinfo.animate([{ opacity: 0, transform: 'translateY(.4rem)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  function mFrame(now: number) {
    mRaf = 0;
    if (!MOB.matches) { row.style.transform = ''; return; }
    const dt = Math.min(64, now - (mLast || now));
    mLast = now;
    const t = target();
    cur = reduced ? t : cur + (t - cur) * Math.min(1, (dt / 1000) * 10);
    cur = Math.max(t - 1, Math.min(t + 1, cur));
    if (Math.abs(t - cur) < 0.001) cur = t;
    const step = units[1].offsetLeft - units[0].offsetLeft;
    row.style.transform = `translate3d(${(-cur * step).toFixed(2)}px,0,0)`;
    mShow(Math.round(t));
    if (cur !== t) mRaf = requestAnimationFrame(mFrame);
  }
  const mApply = () => { if (!mRaf) mRaf = requestAnimationFrame(mFrame); };

  /** the door takes exactly the height left under the text; on short screens the checklist steps aside */
  function mSize() {
    if (!MOB.matches) { pin.style.removeProperty('--uw'); sec.classList.remove('compact'); row.style.transform = ''; return; }
    const fit = () => {
      const pr = pin.getBoundingClientRect(), rr = row.getBoundingClientRect();
      const avail = pr.bottom - rr.top - parseFloat(getComputedStyle(row).paddingTop) - 2;
      return Math.min(innerWidth * 0.6, avail / 2.25);
    };
    sec.classList.remove('compact');
    let w = fit();
    if (w < 125) { sec.classList.add('compact'); w = fit(); }
    pin.style.setProperty('--uw', `${Math.max(110, w).toFixed(1)}px`);
    mApply();
  }

  /** when scrolling stops between two doors, ease onto the nearest one (only while the wall is pinned) */
  function mFromScroll() {
    if (!MOB.matches || busy) return;
    mApply();
    clearTimeout(settleT);
    settleT = window.setTimeout(() => {
      if (busy || performance.now() < swipeLock) return;
      const r = sec!.getBoundingClientRect();
      if (r.top > 0 || r.bottom < innerHeight) return;
      const want = mobY(Math.round(progress() * (n - 1)));
      if (Math.abs(scrollY - want) > 2) scrollToTarget(want);
    }, 220);
  }

  mSize();
  addEventListener('resize', () => { mSize(); mFromScroll(); });
  document.fonts?.ready.then(mSize);
  addEventListener('scroll', mFromScroll, { passive: true });
  lenis?.on('scroll', mApply);

  // a sideways swipe steps exactly one door
  let tx0 = 0, ty0 = 0, i0 = 0;
  sec.addEventListener('touchstart', (e) => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; i0 = Math.round(progress() * (n - 1)); }, { passive: true });
  sec.addEventListener('touchend', (e) => {
    if (!MOB.matches || busy) return;
    const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    swipeLock = performance.now() + 700;
    scrollToTarget(mobY(i0 + (dx < 0 ? 1 : -1)));
  }, { passive: true });

  if (MOB.matches) { mShow(0); cur = target(); mApply(); }
  MOB.addEventListener?.('change', () => { shown = -1; mSize(); mFromScroll(); });
}
