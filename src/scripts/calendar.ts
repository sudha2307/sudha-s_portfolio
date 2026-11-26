/** Flip calendar: the top leaf swings over the rings, then the next word waits underneath. */

const HOLD = 1700;   // ms a word stays up
const FLIP = 1250;   // ms a flip takes

export function initCalendar() {
  const cal = document.getElementById('cal');
  if (!cal) return;
  const $ = <T extends HTMLElement>(sel: string, root: ParentNode = cal) => root.querySelector<T>(sel)!;

  const words: string[] = JSON.parse(cal.dataset.words || '[]');
  const n = words.length;
  if (n < 2) return;

  const body = $('.cal__body');
  const leaf = $('.cal__leaf');
  const face = $('.cal__face');
  const under = $('[data-under]');
  const measure = $('.cal__measure');
  const rings = $('.cal__rings');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0;
  let timer = 0;

  const paint = (page: HTMLElement, k: number) => {
    $('.cal__word', page).textContent = words[k];
    $('.cal__no', page).textContent = `${String(k + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  };

  /** size the page to the longest word; shrink the whole calendar if the column is too narrow */
  function fit() {
    cal!.style.fontSize = '';
    const fs = parseFloat(getComputedStyle(cal!).fontSize);
    let max = 0;
    for (const w of words) {
      measure.textContent = w;
      max = Math.max(max, measure.getBoundingClientRect().width);
    }
    const wEm = max / fs + 0.86; // word + side padding
    body.style.setProperty('--cal-w', `${wEm.toFixed(3)}em`);
    const column = cal!.closest('.h1') ?? cal!.parentElement!;
    const avail = column.getBoundingClientRect().width - fs * 0.25;
    if (wEm * fs > avail) cal!.style.fontSize = `${((fs * avail) / (wEm * fs)).toFixed(2)}px`;
    // spiral rings and punched holes roughly every 0.7em
    const count = Math.max(5, Math.round((wEm - 0.64) / 0.7) + 1);
    rings.innerHTML = '<i></i>'.repeat(count);
    cal!.querySelectorAll('.cal__holes').forEach((h) => (h.innerHTML = '<i></i>'.repeat(count)));
  }

  function flip() {
    if (document.hidden) { timer = window.setTimeout(flip, 600); return; }
    const next = (i + 1) % n;

    if (reduced) {
      i = next; paint(face, i); paint(under, (i + 1) % n);
      timer = window.setTimeout(flip, HOLD + 700);
      return;
    }

    const lin = { duration: FLIP, easing: 'linear', fill: 'forwards' } as const;
    // the face vanishes once the leaf passes the top, so it slips behind the stand instead of over the text
    face.animate([{ opacity: 1 }, { opacity: 1, offset: 0.285 }, { opacity: 0, offset: 0.295 }, { opacity: 0 }], lin);
    // the back of the page catches the light coming over the top, then falls into shadow
    $('.cal__rear', leaf).animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(1.02)', offset: 0.29 }, { filter: 'brightness(.96)', offset: 0.45 }, { filter: 'brightness(.9)' }],
      lin,
    );
    $('.cal__shade', face).animate([{ opacity: 0 }, { opacity: 0.45, offset: 0.2 }, { opacity: 0, offset: 0.275 }, { opacity: 0 }], lin);
    $('.cal__shade', under).animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: FLIP * 0.9, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });

    const swing = leaf.animate(
      [{ transform: 'translateZ(.004em) rotateX(0deg)' }, { transform: 'translateZ(.004em) rotateX(352deg)' }],
      { duration: FLIP, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards' },
    );
    swing.onfinish = () => {
      i = next;
      paint(face, i); // the leaf now shows what was underneath…
      leaf.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      cal!.querySelectorAll('.cal__shade').forEach((s) => s.getAnimations().forEach((a) => a.cancel()));
      paint(under, (i + 1) % n); // …and the next word waits below
      timer = window.setTimeout(flip, HOLD);
    };
  }

  fit();
  document.fonts?.ready.then(fit);
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(fit, 120); });

  const start = () => { clearTimeout(timer); timer = window.setTimeout(flip, 1300); };
  if (document.body.classList.contains('ready')) start();
  else addEventListener('intro:ready', start, { once: true });
}
