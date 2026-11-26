import Lenis from 'lenis';

export let lenis: Lenis | null = null;

/** smooth scrolling (Lenis, on its own animation clock); off for people who prefer reduced motion */
export function initSmoothScroll() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, autoRaf: true });
  return lenis;
}

export function scrollToTarget(target: string | number | HTMLElement, opts: { immediate?: boolean; offset?: number } = {}) {
  if (lenis) {
    lenis.scrollTo(target as any, { duration: 1.4, offset: opts.offset ?? 0, immediate: opts.immediate });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : typeof target === 'number' ? null : target;
  const y = typeof target === 'number' ? target : (el?.getBoundingClientRect().top ?? 0) + scrollY + (opts.offset ?? 0);
  scrollTo({ top: y, behavior: opts.immediate ? 'instant' : 'smooth' });
}

export const stopScroll = () => lenis?.stop();
export const startScroll = () => lenis?.start();
