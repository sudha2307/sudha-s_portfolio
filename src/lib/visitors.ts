/**
 * Today's visitors: a count of unique visitors per day (Chennai time), shown in the header.
 *
 *  - A visitor is an anonymous fingerprint: a one-way SHA-256 of their IP address and browser, salted with
 *    a secret and the date. It can't be turned back into the IP, it changes every day, and it's never stored
 *    as is: Redis keeps it in a HyperLogLog, which can only answer "how many different ones".
 *  - The same person visiting again today adds nothing, so they keep seeing the same number.
 *  - Each day starts from its own random value between 10 and 25 (derived from the date and the secret, so
 *    it's the same for everyone all day and needs no storage). Start 18 → first visitor sees 19, next 20…
 *  - Known bots and crawlers aren't counted.
 *
 * Storage: Upstash Redis when its keys are set (the Vercel ↔ Upstash integration sets KV_REST_API_URL /
 * KV_REST_API_TOKEN; plain Upstash uses UPSTASH_REDIS_REST_URL / _TOKEN). Without keys, `npm run dev` uses an
 * in-memory stand-in so it can be tried locally; a deployed site without keys reports "unavailable" and the
 * header quietly shows the local time instead.
 */
import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';

const TZ = 'Asia/Kolkata';
const BASE_MIN = 10;
const BASE_MAX = 25;
const KEEP_SECONDS = 2 * 24 * 60 * 60; // each day's count is deleted two days later

const env = (k: string) => (import.meta.env?.[k] as string | undefined) ?? process.env[k];
const url = env('KV_REST_API_URL') ?? env('UPSTASH_REDIS_REST_URL');
const token = env('KV_REST_API_TOKEN') ?? env('UPSTASH_REDIS_REST_TOKEN');
/** keeps the fingerprints and the daily starting value unguessable; set VISITOR_SALT in Vercel to any long random text */
const SALT = env('VISITOR_SALT') ?? token ?? 'sudhakar-portfolio-local';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

/** today's date in Chennai, as YYYY-MM-DD */
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now);

/** the day's starting value: 10–25, the same for everyone all day, different each day */
export const baseFor = (day: string) => BASE_MIN + (parseInt(sha(`${SALT}:base:${day}`).slice(0, 8), 16) % (BASE_MAX - BASE_MIN + 1));

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|lighthouse|headless|pingdom|uptime|monitor|curl|wget|python-requests|axios|node-fetch|go-http/i;
export const isBot = (ua: string) => !ua || BOTS.test(ua);

/** the visitor's anonymous fingerprint for today */
export const fingerprint = (ip: string, ua: string, day: string) => sha(`${SALT}:${day}:${ip}:${ua}`).slice(0, 32);

/* ---------- storage ---------- */
type Store = { add(key: string, id: string): Promise<void>; count(key: string): Promise<number> };

const redis = url && token ? new Redis({ url, token }) : null;
const redisStore: Store | null = redis && {
  async add(key, id) {
    await redis.pfadd(key, id);
    await redis.expire(key, KEEP_SECONDS);
  },
  count: (key) => redis.pfcount(key),
};

// local development only: a stand-in that forgets everything when the dev server restarts
const mem = new Map<string, Set<string>>();
const memoryStore: Store = {
  async add(key, id) { (mem.get(key) ?? mem.set(key, new Set()).get(key)!).add(id); },
  async count(key) { return mem.get(key)?.size ?? 0; },
};

export const store: Store | null = redisStore ?? (import.meta.env?.DEV ? memoryStore : null);
export const storeKind = redisStore ? 'redis' : store ? 'memory' : 'none';

export const keyFor = (day: string) => `visitors:${day}`;
