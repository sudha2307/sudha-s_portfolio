export const MODE_KEY = 'sm-mode';
export type Mode = 'light' | 'dark';

export const getMode = (): Mode => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light');

const listeners = new Set<(m: Mode) => void>();
export const onModeChange = (fn: (m: Mode) => void) => listeners.add(fn);

function apply(mode: Mode) {
  const html = document.documentElement;
  if (mode === 'dark') html.dataset.mode = 'dark';
  else delete html.dataset.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#1A1818' : '#E8E4E0');
  try { localStorage.setItem(MODE_KEY, mode); } catch {}
  listeners.forEach((fn) => fn(mode));
}

/** switch with one cross-fade of the whole page (View Transitions) where supported */
export function setMode(mode: Mode) {
  if (mode === getMode()) return;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    doc.startViewTransition(() => apply(mode));
  } else apply(mode);
}

export const toggleMode = () => setMode(getMode() === 'dark' ? 'light' : 'dark');
