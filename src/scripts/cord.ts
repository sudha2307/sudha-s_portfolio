/**
 * Pull cord: a verlet rope hanging from above the top edge, with a spring-loaded ceiling switch.
 * Pull it past the switch's travel and it clicks (toggles light/dark), like a real pull-cord.
 * Let go and the spring snaps it back; the rope swings, settles, and then sleeps so it costs nothing.
 *
 * Input: drag the knob (any pointer), grab the rope anywhere (mouse), brush past it to nudge it,
 * tap / click / Enter / Space for a quick tug.
 */
import { getMode, onModeChange, toggleMode } from './mode';

const N = 26;          // rope segments
const G = 4600;        // gravity px/s² (≈1.2 s swing for a ~30 cm cord)
const STEP = 1 / 120;  // fixed physics step
const ITER = 16;       // constraint passes per step

type P = { x: number; y: number; px: number; py: number; w: number };
type V = { x: number; y: number };

export function initCord() {
  const wrap = document.getElementById('cord');
  const cv = wrap?.querySelector('canvas');
  const hit = document.getElementById('cordHit');
  if (!wrap || !cv || !hit) return;
  const ctx = cv.getContext('2d')!;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dpr = 1, W = 300, H = 500;
  let L = 220, EXT_MAX = 46, HIDDEN = 70, seg = 10, ax = 200, thick = 3.2, knobS = 1;
  const pts: P[] = [];
  let ext = 0, extV = 0, armed = true;           // switch travel + its velocity
  let grab = -1;
  let grabOff: V = { x: 0, y: 0 }, target: V | null = null, ptr: V | null = null, ptrPrev: V | null = null;
  let downAt = 0, downPos: V = { x: 0, y: 0 }, moved = 0;
  let acc = 0, lastT = 0, t = 0;
  let dropped = false, live = false;
  let shadowA = 0.2;

  const readShadow = () => (shadowA = parseFloat(getComputedStyle(root).getPropertyValue('--cord-shadow')) || 0.2);

  /* ---------- layout ---------- */
  function layout() {
    const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    const vw = innerWidth, vh = innerHeight;
    if (vw >= 1024) { L = Math.min(270, Math.max(190, vh * 0.3)); EXT_MAX = 72; thick = 3.7; knobS = 1.3; }
    else if (vw >= 640) { L = Math.min(220, Math.max(160, vh * 0.2)); EXT_MAX = 62; thick = 3.4; knobS = 1.2; }
    else { L = 70; EXT_MAX = 54; thick = 3.1; knobS = 1.1; }
    HIDDEN = EXT_MAX + 18;
    W = Math.min(vw, 340);
    H = Math.round(L + EXT_MAX + 170);
    wrap!.style.height = `${H}px`;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv!.width = Math.round(W * dpr);
    cv!.height = Math.round(H * dpr);

    // desktop: hang just right of the local-time badge
    // smaller screens (menu left, clock right): hang in the gap just left of the badge, never over the time
    let offset = 2.4 * rem;
    const clock = document.querySelector('.hdr .clock');
    if (clock instanceof HTMLElement && clock.offsetWidth) {
      const r = clock.getBoundingClientRect();
      offset = vw >= 1200
        ? Math.max(1.2 * rem, vw - r.right - 2.2 * rem)
        : Math.min(W - 24, vw - r.left + 1.1 * rem);
    }
    const newAx = W - offset;
    seg = (L + HIDDEN) / N;
    if (!pts.length) {
      for (let i = 0; i <= N; i++) {
        const y = -HIDDEN + i * seg;
        pts.push({ x: newAx, y, px: newAx, py: y, w: i === 0 ? 0 : i === N ? 0.28 : 1 });
      }
    } else {
      const dx = newAx - ax;
      for (const p of pts) { p.x += dx; p.px += dx; }
    }
    ax = newAx;
    // how far to draw the cord up so the knob clears the screen when it's tucked away
    wrap!.style.setProperty('--tuck', `${Math.round(L + 80 * knobS)}px`);
    readShadow();
  }

  /* ---------- physics ---------- */
  function step(dt: number) {
    if (!dropped) return;
    t += dt;
    if (grab < 0) {
      // the switch spring, free when nobody is pulling
      const K = 760, C = 21;
      extV += (-K * ext - C * extV) * dt;
      ext += extV * dt;
    }
    if (ext > EXT_MAX * 0.8 && armed && live) {
      armed = false;
      toggleMode();
      try { navigator.vibrate?.(12); } catch {}
    }
    if (ext < EXT_MAX * 0.22) armed = true;

    const a = pts[0];
    a.x = a.px = ax;
    a.y = a.py = -HIDDEN + ext;

    // a faint draught so it never hangs dead still while moving
    const wind = reduced ? 0 : Math.sin(t * 0.63) * 16 + Math.sin(t * 1.71 + 1.3) * 7;
    const damp = grab >= 0 ? 0.992 : 0.9875;
    for (let i = 1; i <= N; i++) {
      if (i === grab) continue;
      const p = pts[i];
      const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * dt * dt * (i / N);
      p.y += vy + G * dt * dt;
    }
    if (grab >= 0 && target) {
      const g = pts[grab];
      g.px = g.x; g.py = g.y;
      g.x = target.x; g.y = target.y;
    }
    for (let k = 0; k < ITER; k++) {
      for (let i = 0; i < N; i++) {
        const p1 = pts[i], p2 = pts[i + 1];
        const w1 = i === grab ? 0 : p1.w, w2 = i + 1 === grab ? 0 : p2.w;
        const sw = w1 + w2;
        if (!sw) continue;
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const diff = (d - seg) / d / sw;
        p1.x += dx * diff * w1; p1.y += dy * diff * w1;
        p2.x -= dx * diff * w2; p2.y -= dy * diff * w2;
      }
    }
    for (let i = 1; i <= N; i++) {
      const p = pts[i];
      p.x = Math.max(14, Math.min(W - 14, p.x));
      p.y = Math.min(H - 46, p.y);
    }
  }

  /** while dragging, the pointer drives the grabbed point and the switch gives way */
  function updateDrag() {
    if (grab < 0 || !ptr) return;
    let tx = ptr.x - grabOff.x, ty = ptr.y - grabOff.y;
    const bx = ax, by = -HIDDEN;
    const reach = grab * seg;
    const dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy) || 1e-6;
    let need = d - reach;
    if (need > EXT_MAX) {
      // past the end stop: heavy, rubbery resistance
      const over = need - EXT_MAX;
      const allowed = reach + EXT_MAX + (over * 0.14) / (1 + over / 160);
      tx = bx + (dx / d) * allowed;
      ty = by + (dy / d) * allowed;
      need = EXT_MAX;
    }
    const prev = ext;
    ext += (Math.max(0, need) - ext) * 0.55;
    extV = (ext - prev) * 60;
    target = { x: Math.max(14, Math.min(W - 14, tx)), y: Math.min(H - 46, ty) };
  }

  /* ---------- input ---------- */
  const local = (e: PointerEvent): V => {
    const r = wrap!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function startDrag(e: PointerEvent, idx: number) {
    wake();
    grab = idx;
    const p = local(e), g = pts[idx];
    grabOff = { x: p.x - g.x, y: p.y - g.y };
    ptr = ptrPrev = p;
    target = { x: g.x, y: g.y };
    downAt = performance.now();
    downPos = p;
    moved = 0;
    wrap!.classList.add('dragging');
    addEventListener('pointermove', onMove, { passive: false });
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);
  }
  function onMove(e: PointerEvent) {
    if (grab < 0) return;
    e.preventDefault();
    ptrPrev = ptr;
    ptr = local(e);
    moved = Math.max(moved, Math.hypot(ptr.x - downPos.x, ptr.y - downPos.y));
  }
  function endDrag() {
    if (grab < 0) return;
    const g = pts[grab];
    if (ptr && ptrPrev) {
      // fling: carry the hand's last velocity into the rope
      g.px = g.x - (ptr.x - ptrPrev.x) * 0.5;
      g.py = g.y - (ptr.y - ptrPrev.y) * 0.5;
    }
    const tap = moved < 6 && performance.now() - downAt < 300;
    grab = -1;
    target = ptr = ptrPrev = null;
    wrap!.classList.remove('dragging');
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', endDrag);
    removeEventListener('pointercancel', endDrag);
    if (tap) tug();
  }
  /** a quick tug yanks the cord just past the click point */
  function tug() {
    wake();
    extV = EXT_MAX * 44;
    pts[N].px = pts[N].x + 1.5;
  }

  hit.addEventListener('pointerdown', (e) => {
    if (!dropped) return;
    e.preventDefault();
    try { hit.setPointerCapture(e.pointerId); } catch {}
    startDrag(e, N);
  });
  hit.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tug(); }
  });
  hit.addEventListener('click', (e) => e.preventDefault());

  // mouse: the rope can be grabbed anywhere along its length
  document.addEventListener('pointerdown', (e) => {
    if (!dropped || e.pointerType !== 'mouse' || e.button !== 0 || grab >= 0 || e.target === hit) return;
    const p = local(e);
    if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
    let best = -1, bd = 11;
    for (let i = 2; i <= N; i++) {
      if (pts[i].y < 0) continue;
      const d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y);
      if (d < bd) { bd = d; best = i; }
    }
    if (best > 0) { e.preventDefault(); startDrag(e, best); }
  });

  // mouse: brushing past the rope nudges it
  let brushLast: V | null = null;
  addEventListener('pointermove', (e) => {
    if (grab >= 0 || e.pointerType !== 'mouse' || !dropped) return;
    const p = local(e);
    if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) { brushLast = null; return; }
    if (brushLast) {
      const vx = p.x - brushLast.x, vy = p.y - brushLast.y;
      let touched = false;
      for (let i = 2; i <= N; i++) {
        const q = pts[i], d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < 16) { const f = (1 - d / 16) * 0.35; q.x += vx * f; q.y += vy * f * 0.5; touched = true; }
      }
      if (touched) wake();
    }
    brushLast = p;
  }, { passive: true });

  /* ---------- drawing ---------- */
  function pathThrough(c: CanvasRenderingContext2D, ps: P[]) {
    c.beginPath();
    c.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < ps.length - 1; i++) {
      c.quadraticCurveTo(ps[i].x, ps[i].y, (ps[i].x + ps[i + 1].x) / 2, (ps[i].y + ps[i + 1].y) / 2);
    }
    const l = ps[ps.length - 1];
    c.lineTo(l.x, l.y);
  }

  /** evenly spaced points along the rope, for the braid's twist marks */
  function samples(ps: P[], spacing: number) {
    const out: { x: number; y: number; tx: number; ty: number }[] = [];
    let carry = 0;
    for (let i = 0; i < ps.length - 1; i++) {
      const a = ps[i], b = ps[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1e-6;
      let s = carry;
      while (s < len) { out.push({ x: a.x + (dx * s) / len, y: a.y + (dy * s) / len, tx: dx / len, ty: dy / len }); s += spacing; }
      carry = s - len;
    }
    return out;
  }

  /** an acorn-shaped knob: narrow neck under the cap, full belly, rounded base (local units, hanging along +y) */
  function knobPath(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-3.4, 7);
    c.bezierCurveTo(-4.2, 11, -10.2, 14.5, -10.2, 23);
    c.bezierCurveTo(-10.2, 31, -5.8, 36, 0, 36);
    c.bezierCurveTo(5.8, 36, 10.2, 31, 10.2, 23);
    c.bezierCurveTo(10.2, 14.5, 4.2, 11, 3.4, 7);
    c.closePath();
  }

  function drawKnob(c: CanvasRenderingContext2D, x: number, y: number, ang: number, shadowOnly: boolean) {
    c.save();
    c.translate(x, y);
    c.rotate(ang - Math.PI / 2);
    c.scale(knobS, knobS);
    if (shadowOnly) {
      knobPath(c); c.fill();
      c.fillRect(-3.6, -0.5, 7.2, 8);
      c.restore();
      return;
    }
    // brass cap where the cord is crimped
    const cap = c.createLinearGradient(-3.8, 0, 3.8, 0);
    cap.addColorStop(0, '#5a482a'); cap.addColorStop(0.32, '#ead8a2'); cap.addColorStop(0.58, '#b39552'); cap.addColorStop(1, '#46371d');
    c.fillStyle = cap;
    c.beginPath();
    if (c.roundRect) c.roundRect(-3.7, -0.6, 7.4, 8.2, 1.3); else c.rect(-3.7, -0.6, 7.4, 8.2);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,.22)';
    c.fillRect(-3.7, 2.8, 7.4, 0.7);
    c.fillRect(-3.7, 4.8, 7.4, 0.6);

    // walnut body
    knobPath(c);
    const body = c.createLinearGradient(-10.2, 0, 10.2, 0);
    body.addColorStop(0, '#22140b'); body.addColorStop(0.2, '#673c20'); body.addColorStop(0.4, '#a6673b');
    body.addColorStop(0.6, '#7a4727'); body.addColorStop(0.86, '#392112'); body.addColorStop(1, '#1b1009');
    c.fillStyle = body;
    c.fill();
    c.save();
    knobPath(c);
    c.clip();
    // grain lines
    c.strokeStyle = 'rgba(30,14,6,.26)';
    c.lineWidth = 0.55;
    for (let k = -3; k <= 3; k++) {
      c.beginPath();
      c.moveTo(k * 2.5 - 0.5, 8);
      c.bezierCurveTo(k * 3 + 1, 17, k * 2.3 - 1, 27, k * 1.7, 36);
      c.stroke();
    }
    // key light from the top-left, occlusion at the base
    const hl = c.createRadialGradient(-3.8, 18, 0.5, -3.8, 18, 9.5);
    hl.addColorStop(0, 'rgba(255,226,190,.42)'); hl.addColorStop(1, 'rgba(255,226,190,0)');
    c.fillStyle = hl; c.fillRect(-11, 6, 22, 31);
    const occ = c.createLinearGradient(0, 25, 0, 36.5);
    occ.addColorStop(0, 'rgba(0,0,0,0)'); occ.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = occ; c.fillRect(-11, 6, 22, 31);
    c.restore();
    // specular streak
    c.fillStyle = 'rgba(255,240,220,.38)';
    c.beginPath();
    c.ellipse(-4.6, 21, 1.1, 5.4, -0.08, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function draw() {
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const last = pts[N], prev = pts[N - 1];
    const ang = Math.atan2(last.y - prev.y, last.x - prev.x);

    // soft cast shadow on the wall behind
    c.save();
    c.translate(7, 11);
    if ('filter' in c) c.filter = 'blur(3px)';
    c.strokeStyle = `rgba(0,0,0,${shadowA * 0.8})`;
    c.lineWidth = thick + 1;
    c.lineCap = 'round';
    pathThrough(c, pts);
    c.stroke();
    c.fillStyle = `rgba(0,0,0,${shadowA})`;
    drawKnob(c, last.x, last.y, ang, true);
    c.restore();

    // braided cotton cord: dark edge, body, twist marks, lit side
    c.lineCap = 'round';
    c.lineJoin = 'round';
    pathThrough(c, pts);
    c.strokeStyle = '#6f6455'; c.lineWidth = thick + 1.3; c.stroke();
    c.strokeStyle = '#d6ccba'; c.lineWidth = thick; c.stroke();
    c.lineWidth = Math.max(0.6, thick * 0.24);
    c.strokeStyle = 'rgba(96,82,64,.55)';
    c.beginPath();
    for (const q of samples(pts, thick * 1.05)) {
      if (q.y < -2) continue;
      const nx = -q.ty, ny = q.tx, h = thick * 0.5;
      c.moveTo(q.x - nx * h - q.tx * h * 0.7, q.y - ny * h - q.ty * h * 0.7);
      c.lineTo(q.x + nx * h + q.tx * h * 0.7, q.y + ny * h + q.ty * h * 0.7);
    }
    c.stroke();
    c.save();
    c.translate(-thick * 0.2, -thick * 0.05);
    pathThrough(c, pts);
    c.strokeStyle = 'rgba(255,252,244,.55)';
    c.lineWidth = thick * 0.28;
    c.stroke();
    c.restore();

    drawKnob(c, last.x, last.y, ang, false);

    // keep the hit target on the knob
    const kx = last.x + Math.cos(ang) * 21 * knobS, ky = last.y + Math.sin(ang) * 21 * knobS;
    hit!.style.transform = `translate(${kx}px, ${ky}px)`;
  }

  /* ---------- loop: sleeps once the rope hangs still ---------- */
  let sleeping = false, still = 0, touchedAt = 0;
  function wake() {
    still = 0;
    touchedAt = performance.now();
    if (!sleeping) return;
    sleeping = false;
    lastT = 0;
    acc = 0;
    requestAnimationFrame(loop);
  }
  function loop(now: number) {
    if (!lastT) lastT = now;
    const dt = Math.min((now - lastT) / 1000, 1 / 20);
    lastT = now;
    updateDrag();
    acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    // left alone, the swing calms a little faster so the rope comes to rest sooner
    if (dropped && live && grab < 0 && now - touchedAt > 2500) {
      for (const q of pts) { q.px += (q.x - q.px) * 0.06; q.py += (q.y - q.py) * 0.06; }
    }
    draw();
    let motion = Math.abs(extV) + Math.abs(ext);
    for (const q of pts) motion = Math.max(motion, Math.abs(q.x - q.px) + Math.abs(q.y - q.py));
    if (dropped && live && grab < 0 && motion < 0.06) {
      if (++still > 30) {
        for (const q of pts) { q.px = q.x; q.py = q.y; }
        sleeping = true;
        return;
      }
    } else still = 0;
    requestAnimationFrame(loop);
  }

  /* ---------- start ---------- */
  const syncAria = () => hit.setAttribute('aria-checked', String(getMode() === 'dark'));
  syncAria();
  onModeChange(() => { syncAria(); readShadow(); wake(); });

  layout();
  // folded up out of view above the switch; it drops and swings into place after the intro
  pts.forEach((p, i) => { p.y = p.py = -HIDDEN - i * seg * 0.98; p.x = p.px = ax + Math.sin(i * 0.5) * 1.5; });
  const drop = () => {
    dropped = true;
    for (const p of pts) p.px = p.x - 0.45; // a slight sideways swing as it falls
    setTimeout(() => (live = true), 900);
  };
  if (document.body.classList.contains('ready')) drop();
  else addEventListener('intro:ready', () => setTimeout(drop, 650), { once: true });

  /* phones and tablets: past the hero, the cord is drawn up out of the way (pinned sections sit right
     under the header where the knob hangs); back at the top it drops down again */
  const tuck = () => {
    const away = innerWidth < 1200 && scrollY > innerHeight * 0.5;
    if (wrap!.classList.contains('tucked') === away) return;
    wrap!.classList.toggle('tucked', away);
    if (!away) { pts[N].px = pts[N].x - 1.2; wake(); } // a little swing as it comes back down
  };
  addEventListener('scroll', tuck, { passive: true });
  tuck();

  let rt = 0;
  addEventListener('resize', () => {
    wake();
    tuck();
    clearTimeout(rt);
    rt = window.setTimeout(() => { layout(); wake(); }, 100);
  });
  requestAnimationFrame(loop);
}
