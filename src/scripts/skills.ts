/**
 * The skills keyboard: hover, focus or tap a key to press it; the display types out its name and note.
 * When the keyboard first comes into view, a quick wave of light runs across the keys.
 */
export function initSkills() {
  const sec = document.getElementById('skills');
  const kb = document.getElementById('kb');
  if (!sec || !kb) return;
  const keys = [...kb.querySelectorAll<HTMLButtonElement>('.key')];
  const nameEl = kb.querySelector<HTMLElement>('[data-kb-name]')!;
  const noteEl = kb.querySelector<HTMLElement>('[data-kb-note]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let typer = 0, current: HTMLButtonElement | null = null, touched = false;

  /** type the name out a few characters at a time */
  function type(name: string, note: string, brand: string) {
    clearInterval(typer);
    kb!.style.setProperty('--kb-ink', brand.startsWith('#') ? brand : '');
    noteEl.textContent = note;
    if (reduced) { nameEl.textContent = name.toLowerCase(); return; }
    let n = 0;
    kb!.classList.add('typing');
    nameEl.textContent = '';
    typer = window.setInterval(() => {
      n += 1;
      nameEl.textContent = name.toLowerCase().slice(0, n);
      if (n >= name.length) { clearInterval(typer); kb!.classList.remove('typing'); }
    }, 38);
  }

  function press(k: HTMLButtonElement) {
    touched = true;
    if (current && current !== k) current.classList.remove('on');
    current = k;
    k.classList.add('on');
    type(k.dataset.name!, k.dataset.note!, getComputedStyle(k).getPropertyValue('--brand').trim());
  }
  const release = (k: HTMLButtonElement) => { k.classList.remove('on'); if (current === k) current = null; };

  keys.forEach((k) => {
    k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') press(k); });
    k.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') release(k); });
    k.addEventListener('focus', () => { if (k.matches(':focus-visible')) press(k); });
    k.addEventListener('blur', () => release(k));
    // touch and click: a short, real key press
    k.addEventListener('click', () => {
      press(k);
      if (!matchMedia('(hover: hover)').matches) setTimeout(() => release(k), 260);
    });
  });

  /* the keyboard rises in; then a wave of light runs across the keys once */
  const wave = () => {
    if (reduced || touched) return;
    keys.forEach((k, i) => {
      setTimeout(() => { if (!touched) k.classList.add('lit'); }, 700 + i * 55);
      setTimeout(() => k.classList.remove('lit'), 700 + i * 55 + 380);
    });
  };
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { sec.classList.add('in'); io.disconnect(); wave(); }
    }, { threshold: 0.25 });
    io.observe(kb);
  } else sec.classList.add('in');
}
