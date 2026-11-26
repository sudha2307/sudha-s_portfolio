/**
 * "Let's connect": the section rises in when it scrolls into view, and each card leans gently toward the
 * pointer while you're over it (mouse / trackpad only).
 */
export function initConnect() {
  const sec = document.getElementById('connect');
  if (!sec) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { sec.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(sec);
  } else sec.classList.add('in');

  if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const MAX = 6; // degrees
  sec.querySelectorAll<HTMLElement>('.cnc').forEach((card) => {
    const tilt = card.querySelector<HTMLElement>('.cnc__tilt')!;
    card.addEventListener('pointermove', (e) => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add('live');
      tilt.style.setProperty('--ry', `${(x * MAX * 2).toFixed(2)}deg`);
      tilt.style.setProperty('--rx', `${(-y * MAX * 2).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('live');
      tilt.style.setProperty('--ry', '0deg');
      tilt.style.setProperty('--rx', '0deg');
    });
  });
}
