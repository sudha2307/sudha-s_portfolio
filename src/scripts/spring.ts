/**
 * Tiny spring (mass 1, semi-implicit Euler) + declarative hover effects.
 *
 *   data-h="s 1 1.04|y 0 -2|o .8 1"   property, rest value, hover value (s=scale x/y=translate r=rotate o=opacity)
 *   data-hs="320 22"                   tension, friction
 *   data-ht="button"                   closest ancestor that triggers the hover (defaults to the element)
 */

export class Spring {
  value: number;
  target: number;
  velocity = 0;
  constructor(v: number, public tension = 320, public friction = 22) {
    this.value = this.target = v;
  }
  /** returns true while still moving */
  step(dt: number) {
    const f = -this.tension * (this.value - this.target) - this.friction * this.velocity;
    this.velocity += f * dt;
    this.value += this.velocity * dt;
    if (Math.abs(this.velocity) < 0.0005 && Math.abs(this.value - this.target) < 0.0005) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}

type Prop = { key: string; rest: number; hover: number; spring: Spring };
type Hover = { el: HTMLElement; props: Prop[] };

const active = new Set<Hover>();
let raf = 0;
let last = 0;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function render(h: Hover) {
  let x = 0, y = 0, r = 0, s = 1, o: number | null = null;
  for (const p of h.props) {
    const v = p.spring.value;
    if (p.key === 'x') x = v;
    else if (p.key === 'y') y = v;
    else if (p.key === 'r') r = v;
    else if (p.key === 's') s = v;
    else if (p.key === 'o') o = v;
  }
  h.el.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
  if (o !== null) h.el.style.opacity = String(o);
}

function tick(now: number) {
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
  last = now;
  for (const h of active) {
    let moving = false;
    for (const p of h.props) moving = p.spring.step(dt) || moving;
    render(h);
    if (!moving) active.delete(h);
  }
  raf = active.size ? requestAnimationFrame(tick) : 0;
}

function wake(h: Hover) {
  active.add(h);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

export function initHovers(root: ParentNode = document) {
  if (!matchMedia('(hover: hover)').matches) return;
  root.querySelectorAll<HTMLElement>('[data-h]:not([data-h-on])').forEach((el) => {
    el.dataset.hOn = '';
    const [tension, friction] = (el.dataset.hs || '320 22').split(' ').map(Number);
    const props: Prop[] = el.dataset.h!.split('|').map((part) => {
      const [key, rest, hover] = part.trim().split(/\s+/);
      return { key, rest: +rest, hover: +hover, spring: new Spring(+rest, tension, friction) };
    });
    const h: Hover = { el, props };
    const trigger = (el.dataset.ht && el.closest<HTMLElement>(el.dataset.ht)) || el;
    const set = (on: boolean) => {
      if (reduced()) return;
      for (const p of props) p.spring.target = on ? p.hover : p.rest;
      wake(h);
    };
    trigger.addEventListener('pointerenter', () => set(true));
    trigger.addEventListener('pointerleave', () => set(false));
  });
}
