import { site } from '../data/site';

const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: site.timeZone, hour: 'numeric', minute: '2-digit', hour12: true });
const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: site.timeZone, day: 'numeric', month: 'long', year: 'numeric' });

/** "5:46am" and "20 November, 2026", always in Chennai time */
function tick() {
  const now = new Date();
  const time = timeFmt.format(now).replace(/\s?(AM|PM)/, (_, p: string) => p.toLowerCase());
  const [d, m, y] = dateFmt.format(now).split(' ');
  document.querySelectorAll('[data-time]').forEach((el) => (el.textContent = time));
  document.querySelectorAll('[data-date]').forEach((el) => (el.textContent = `${d} ${m}, ${y}`));
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = y));
}

export function initClock() {
  tick();
  // line the updates up with the turn of each minute
  setTimeout(() => { tick(); setInterval(tick, 60_000); }, (60 - new Date().getSeconds()) * 1000);
}
