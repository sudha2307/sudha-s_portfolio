/**
 * App-store flip cards (components/StoreCards.astro): like the ability card, each one leans toward the pointer
 * and catches the light where it points, and a click / tap / Enter turns it over.
 * Only CSS variables change here; the card's transition does the smoothing.
 */
const MAX = 14; // degrees of tilt at the card's edge

export function initStoreCards() {
  const cards = document.querySelectorAll<HTMLButtonElement>('.sc');
  if (!cards.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  cards.forEach((sc) => {
    const set = (x: number, y: number, on: boolean) => {
      sc.style.setProperty('--rx', `${(-y * MAX).toFixed(2)}deg`);
      sc.style.setProperty('--ry', `${(x * MAX).toFixed(2)}deg`);
      sc.style.setProperty('--px', `${((x + 1) * 50).toFixed(1)}%`);
      sc.style.setProperty('--py', `${((y + 1) * 50).toFixed(1)}%`);
      sc.classList.toggle('hov', on);
    };
    const aim = (e: PointerEvent) => {
      if (reduced) return;
      const r = sc.getBoundingClientRect();
      const c = (v: number) => Math.max(-1, Math.min(1, v));
      set(c(((e.clientX - r.left) / r.width) * 2 - 1), c(((e.clientY - r.top) / r.height) * 2 - 1), true);
    };
    const rest = () => set(0, 0, false);
    sc.addEventListener('pointermove', aim);
    sc.addEventListener('pointerdown', aim);
    sc.addEventListener('pointerleave', rest);
    // a finger lifts: the card settles back after its turn
    sc.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') setTimeout(rest, 350); });
    sc.addEventListener('pointercancel', rest);
    sc.addEventListener('click', () => {
      const flipped = sc.classList.toggle('flip');
      sc.setAttribute('aria-pressed', String(flipped));
    });
  });
}
