/**
 * /api/visitors — today's visitor count for the header.
 *   POST: counts this visitor (once per day, however often they come back) and returns the count.
 *   GET:  returns the count without counting anyone (the header refreshes with this).
 * Runs on demand as a Vercel function; everything else on the site stays static.
 */
import type { APIRoute } from 'astro';
import { baseFor, fingerprint, isBot, keyFor, store, storeKind, today } from '../../lib/visitors';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

async function respond(count: boolean, request: Request, clientAddress?: string) {
  if (!store) return json({ ok: false, reason: 'unavailable' }, 503);
  const day = today();
  const ua = request.headers.get('user-agent') ?? '';
  try {
    if (count && !isBot(ua)) {
      const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || clientAddress || '';
      await store.add(keyFor(day), fingerprint(ip, ua, day));
    }
    const visitors = await store.count(keyFor(day));
    return json({ ok: true, day, count: baseFor(day) + visitors, store: storeKind });
  } catch {
    return json({ ok: false, reason: 'error' }, 503);
  }
}

export const POST: APIRoute = (ctx) => {
  const { request } = ctx;
  // only this site may count visits
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ ok: false, reason: 'forbidden' }, 403);
  return respond(true, request, safeAddress(() => ctx.clientAddress));
};

export const GET: APIRoute = (ctx) => respond(false, ctx.request, safeAddress(() => ctx.clientAddress));

/** Astro throws when the client address isn't available (e.g. some dev setups) */
function safeAddress(get: () => string) {
  try { return get(); } catch { return undefined; }
}
