import { inject } from '@vercel/analytics';
import { initAbilityCard } from './abilityCard';
import { initCalendar } from './calendar';
import { initCerts } from './certs';
import { initClock } from './clock';
import { initContact } from './contact';
import { initConnect } from './connect';
import { initCord } from './cord';
import { initCursor } from './cursor';
import { initDoors } from './doors';
import { initNavMenu, initStickyHeader } from './header';
import { runLoader } from './loader';
import { initReveal } from './reveal';
import { initRoom } from './room';
import { initRoomCards } from './roomCards';
import { initRouter } from './router';
import { initSkills } from './skills';
import { initSmoothScroll } from './smooth';
import { initHovers } from './spring';
import { initStoreCards } from './storeCards';
import { initStory } from './story';
import { initVisitors } from './visitors';

/** each feature starts on its own: if one ever fails, it's logged and the rest of the site still works */
const safe = (name: string, fn: () => unknown) => {
  try { fn(); } catch (e) { console.error(`[${name}]`, e); }
};

safe('smooth scroll', initSmoothScroll);
safe('header', initStickyHeader);
safe('menu', initNavMenu);
safe('clock', initClock);
safe('router', initRouter);
safe('hovers', initHovers);
safe('calendar', initCalendar);
safe('reveal', initReveal);
safe('cord', initCord);
safe('doors', initDoors);     // after the router: it takes over the door links in the nav and footer
safe('contact', initContact); // after the router: it takes over every "Hire me" / "Contact"
safe('room', initRoom);
safe('room cards', initRoomCards);
safe('store cards', initStoreCards);
safe('skills', initSkills);
safe('story', initStory);
safe('ability card', initAbilityCard);
safe('certifications', initCerts);
safe('cursor', initCursor);
safe('connect', initConnect);
safe('visitors', initVisitors);

/* visitor counts: Vercel Web Analytics (no cookies, so no consent banner). Only on the live site, and never
   from a room shown inside the home page, so a visit isn't counted twice. */
if (!/^(localhost|127\.|192\.168\.|\[::1\])/.test(location.hostname) && !document.documentElement.classList.contains('embed')) {
  safe('analytics', () => inject({ mode: 'production' }));
}

/* the entrance: plays once the page is ready to be seen (on the home page, when the loader opens) */
let isReady = false;
const ready = () => {
  if (isReady) return;
  isReady = true;
  requestAnimationFrame(() => {
    document.body.classList.add('ready');
    dispatchEvent(new Event('intro:ready'));
  });
};
if (document.getElementById('loader')) runLoader(ready);
else {
  // no loader (a door's page): open as soon as the fonts are in, and never wait long for them
  document.fonts ? document.fonts.ready.then(ready) : ready();
  setTimeout(ready, 1500);
}
