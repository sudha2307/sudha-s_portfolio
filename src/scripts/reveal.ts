/**
 * Colour reveal: moving the cursor over the hero photo paints the colour version in along the trail,
 * which then slowly fades back to black & white.
 *
 * The trail is a soft mask. Each frame the canvas shows  bw·(1−mask) + colour·mask  (combined with
 * 'lighter'), so semi-transparent hair edges keep exactly their opacity instead of doubling up.
 * While idle, the canvas is cleared and the plain <img> shows, so it costs nothing.
 */

type Opts = { brush?: number; decay?: number };

export function initReveal({ brush = 143, decay = 0.016 }: Opts = {}) {
  const stage = document.getElementById('fig');
  const canvas = document.getElementById('figCanvas') as HTMLCanvasElement | null;
  const base = document.getElementById('figBase') as HTMLImageElement | null;
  if (!stage || !canvas || !base) return;

  // touch screens and small layouts keep the black & white photo
  const noReveal =
    matchMedia('(max-width: 1023.98px), (hover: none)').matches ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (noReveal || !stage.dataset.color) { canvas.remove(); return; }

  const ctx = canvas.getContext('2d')!;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const make = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')!] as const; };
  const [bwC, bwX] = make();
  const [colC, colX] = make();
  const [mask, mX] = make();
  const [tmp, tX] = make();

  const bwImg = new Image();
  const colImg = new Image();
  bwImg.src = base.currentSrc || base.src;
  colImg.decoding = 'async';
  // the colour layer is only needed once someone points at the photo
  const loadColour = () => { if (!colImg.src) colImg.src = stage.dataset.color!; };
  stage.addEventListener('pointerenter', loadColour, { once: true });
  setTimeout(loadColour, 2500);

  let W = 1, H = 1, radius = brush * dpr;
  const points: { x: number; y: number }[] = [];
  let last: { x: number; y: number } | null = null;
  let idle = 999, running = false, showing = false;

  /** same placement as the <img>: object-fit contain, anchored bottom-centre */
  function fitDraw(x: CanvasRenderingContext2D, img: HTMLImageElement) {
    x.clearRect(0, 0, W, H);
    if (!img.naturalWidth) return;
    const s = Math.min(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    x.drawImage(img, (W - dw) / 2, H - dh, dw, dh);
  }

  function measure() {
    const r = stage!.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * dpr));
    H = Math.max(1, Math.round(r.height * dpr));
    for (const c of [canvas!, bwC, colC, mask, tmp]) { c.width = W; c.height = H; }
    radius = brush * dpr * Math.min(1, r.height / 700); // smaller brush on smaller photos
    fitDraw(bwX, bwImg);
    fitDraw(colX, colImg);
    hide();
  }
  bwImg.onload = () => fitDraw(bwX, bwImg);
  colImg.onload = () => fitDraw(colX, colImg);

  function stamp(x: number, y: number) {
    const g = mX.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,.82)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    mX.globalCompositeOperation = 'source-over';
    mX.fillStyle = g;
    mX.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function render() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bwC, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(mask, 0, 0); // bw · (1 − mask)
    tX.globalCompositeOperation = 'source-over';
    tX.clearRect(0, 0, W, H);
    tX.drawImage(colC, 0, 0);
    tX.globalCompositeOperation = 'destination-in';
    tX.drawImage(mask, 0, 0); // colour · mask
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(tmp, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  function show() {
    if (showing) return;
    showing = true;
    render();
    base!.style.visibility = 'hidden';
  }
  function hide() {
    showing = false;
    base!.style.visibility = '';
    ctx.clearRect(0, 0, W, H);
    mX.clearRect(0, 0, W, H);
  }

  function frame() {
    const drawing = points.length > 0;
    idle = drawing ? 0 : idle + 1;
    if (idle >= 120) { hide(); running = false; return; } // ~2 s after the cursor stops, back to the plain photo
    const fade = drawing ? decay : Math.min(decay + idle * 0.004, 0.5);
    mX.globalCompositeOperation = 'destination-out';
    mX.fillStyle = `rgba(0,0,0,${fade})`;
    mX.fillRect(0, 0, W, H);
    if (drawing) { for (const p of points) stamp(p.x, p.y); points.length = 0; }
    render();
    show();
    requestAnimationFrame(frame);
  }

  addEventListener('pointermove', (e) => {
    if (!colImg.naturalWidth || !bwImg.naturalWidth) return;
    const r = stage!.getBoundingClientRect();
    const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
    if (x < -radius || y < -radius || x > W + radius || y > H + radius) { last = null; return; }
    if (last) {
      // fill the gap between fast moves so the stroke stays continuous
      const dx = x - last.x, dy = y - last.y;
      const n = Math.min(Math.ceil(Math.hypot(dx, dy) / Math.max(radius * 0.3, 1)), 60);
      for (let i = 1; i <= n; i++) points.push({ x: last.x + (dx * i) / n, y: last.y + (dy * i) / n });
    } else points.push({ x, y });
    last = { x, y };
    if (!running) { running = true; idle = 0; requestAnimationFrame(frame); }
  }, { passive: true });

  new ResizeObserver(measure).observe(stage);
  measure();
}
