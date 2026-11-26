/**
 * My story: the chapters scroll naturally. The dot rides the line (CSS sticky); this script decides which
 * chapter is "on" (the one reaching the middle of the screen), rolls the year back to it, fills the meter,
 * changes the backdrop's colour, and draws a tunnel of clock faces behind the year that carries you deeper
 * into the past as you scroll (desktop only; it costs nothing on phones or with reduced motion).
 */
export function initStory() {
  const found = document.querySelector<HTMLElement>('.story');
  if (!found) return;
  const sec: HTMLElement = found;
  const line = sec.querySelector<HTMLElement>('.story__line')!;
  const list = sec.querySelector<HTMLElement>('.story__list')!;
  const chs = [...list.querySelectorAll<HTMLElement>('.ch')];
  const N = chs.length;
  const cols = [...sec.querySelectorAll<HTMLElement>('.dg__c')];
  const when = sec.querySelector<HTMLElement>('.story__when')!;
  const count = sec.querySelector<HTMLElement>('.story__count')!;
  const cv = sec.querySelector<HTMLCanvasElement>('.story__bg')!;
  const ctx = cv.getContext('2d')!;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = () => innerWidth >= 768;

  /* ---------- the current chapter ---------- */
  let shownYear = '', shown = -1;
  const setYear = (y: string) => {
    if (y === shownYear) return;
    shownYear = y;
    y.split('').forEach((d, k) => cols[k]?.style.setProperty('--d', d));
  };
  const show = (i: number) => {
    if (i === shown) return;
    shown = i;
    chs.forEach((c, k) => c.classList.toggle('on', k === i));
    setYear(chs[i].dataset.y!);
    when.textContent = chs[i].dataset.when!;
    count.textContent = String(i + 1).padStart(2, '0');
    sec.classList.toggle('is-now', i === 0);
    sec.dataset.ch = String(i);
  };

  /* ---------- the tunnel of clock faces ---------- */
  let W = 0, H = 0, dpr = 1, rgb = '26,24,24';
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  };
  const readRgb = () => { rgb = (getComputedStyle(root).getPropertyValue('--fg-rgb') || '26,24,24').trim(); };
  const RINGS = 16, GAP = 340, FOCAL = 520, R = 620, TICKS = 60;
  const dust = Array.from({ length: 70 }, () => ({
    a: Math.random() * Math.PI * 2, r: 120 + Math.random() * 760, z: Math.random() * RINGS * GAP, s: 0.6 + Math.random() * 1.4,
  }));

  function tunnel(p: number) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.5, cy = H * 0.55, k = Math.min(W, H) / 900;
    const camZ = p * (N - 1) * GAP * 1.6;     // scrolling carries you deeper into the past
    const spin = -p * Math.PI * 1.5;           // and the dials wind backwards
    const len = RINGS * GAP;
    ctx.lineCap = 'round';
    for (let i = 0; i < RINGS; i++) {
      const z = (((i * GAP - camZ) % len) + len) % len + 60; // distance ahead, recycled
      const s = (FOCAL / z) * k;
      // fades in from the distance and out before it reaches you, so it never sits over the words
      const fog = Math.min(1, Math.max(0, (z - 260) / 1100)) * Math.max(0, 1 - z / len);
      if (fog <= 0.01) continue;
      const rr = R * s, rot = spin + i * 0.21;
      ctx.strokeStyle = `rgba(${rgb},${(fog * 0.12).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.5, 1.2 * s);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      // minute and hour ticks, batched into two paths per dial
      const every = TICKS / 12;
      for (const hour of [false, true]) {
        const l = (hour ? 46 : 18) * s;
        ctx.beginPath();
        for (let j = 0; j < TICKS; j++) {
          if ((j % every === 0) !== hour) continue;
          const a = rot + (j / TICKS) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
          ctx.moveTo(cx + c * (rr - l), cy + d * (rr - l));
          ctx.lineTo(cx + c * rr, cy + d * rr);
        }
        ctx.strokeStyle = `rgba(${rgb},${(fog * (hour ? 0.3 : 0.14)).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, (hour ? 3 : 1.4) * s);
        ctx.stroke();
      }
      // one hand per dial
      if (rr < Math.min(W, H) * 0.45) {
        const ha = rot * 3 + i;
        ctx.strokeStyle = `rgba(${rgb},${(fog * 0.16).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, 2 * s);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * rr * 0.55, cy + Math.sin(ha) * rr * 0.55); ctx.stroke();
      }
    }
    // dust drifting past
    for (const q of dust) {
      const z = (((q.z - camZ * 1.1) % len) + len) % len + 40, s = (FOCAL / z) * k;
      const fog = Math.min(1, Math.max(0, (z - 300) / 900)) * Math.max(0, 1 - z / len);
      const a = q.a + spin * 0.3;
      ctx.fillStyle = `rgba(${rgb},${(fog * 0.35).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * q.r * s, cy + Math.sin(a) * q.r * s, Math.max(0.4, q.s * s * 2.2), 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------- positions along the line: measured on load and resize, never during a scroll ---------- */
  let firstY = 0, lastY = 0;
  function measure() {
    const mark = (c: HTMLElement) => list.offsetTop + c.offsetTop + (c.firstElementChild as HTMLElement).offsetTop + 8;
    firstY = mark(chs[0]);
    lastY = mark(chs[N - 1]);
    const last = chs[N - 1];
    const endY = list.offsetTop + last.offsetTop + last.offsetHeight - parseFloat(getComputedStyle(last).paddingBottom);
    for (const el of sec.querySelectorAll<HTMLElement>('.story__rail, .story__dtrack, .story__ttrack')) {
      el.style.setProperty('--r0', `${firstY}px`);
      el.style.setProperty('--rh', `${endY - firstY}px`);
    }
    if (wide()) size();
  }

  let raf = 0;
  function update() {
    raf = 0;
    const lr = line.getBoundingClientRect(), mid = innerHeight * 0.5;
    // the dot sits wherever the middle of the screen falls on the line
    const y = Math.min(lastY, Math.max(firstY, mid - lr.top));
    const p = (y - firstY) / Math.max(1, lastY - firstY);
    sec.style.setProperty('--p', p.toFixed(4));
    sec.classList.toggle('at-start', p < 0.002);
    let i = 0;
    for (let k = 0; k < N; k++) if (lr.top + list.offsetTop + chs[k].offsetTop < mid + 40) i = k;
    show(i);
    // only draw while the section is actually on screen
    const r = sec.getBoundingClientRect();
    if (wide() && !reduced && r.bottom > 0 && r.top < innerHeight) tunnel(p);
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); });
  new MutationObserver(() => { readRgb(); queue(); }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  readRgb();
  measure();
  show(0);
  update();
  document.fonts?.ready.then(() => { measure(); queue(); });
  addEventListener('load', () => { measure(); queue(); });
}
