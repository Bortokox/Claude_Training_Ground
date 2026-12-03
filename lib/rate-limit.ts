import "server-only";

/**
 * Limits password guessing on the login page. Kept in memory, so it resets
 * when the server restarts, which is fine for a single small server.
 *
 * - Per visitor: 5 wrong passwords within 15 minutes locks that visitor out
 *   for 15 minutes. A correct password clears their count.
 * - Overall: more than 100 wrong passwords in an hour (from anywhere) pauses
 *   all logins until the hour is up, in case someone spreads guesses over
 *   many addresses.
 */
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;
const LOCK_MS = 15 * 60_000;
const GLOBAL_MAX = 100;
const GLOBAL_WINDOW_MS = 60 * 60_000;

type Entry = { failures: number[]; lockedUntil: number };
const clients = new Map<string, Entry>();
let globalFailures: number[] = [];

/**
 * Who is trying to log in. Behind Cloudflare the real address is in
 * cf-connecting-ip; behind other proxies in x-real-ip / x-forwarded-for.
 */
export function clientKey(h: Headers) {
  const ip =
    h.get("cf-connecting-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0];
  return ip?.trim() || "local";
}

function prune(now: number) {
  globalFailures = globalFailures.filter((t) => now - t < GLOBAL_WINDOW_MS);
  for (const [key, e] of clients) {
    e.failures = e.failures.filter((t) => now - t < WINDOW_MS);
    if (!e.failures.length && e.lockedUntil <= now) clients.delete(key);
  }
}

/** Milliseconds until this visitor may try again, or 0 if they may now. */
export function loginBlockedFor(key: string, now = Date.now()) {
  prune(now);
  const own = Math.max(0, (clients.get(key)?.lockedUntil ?? 0) - now);
  const global = globalFailures.length >= GLOBAL_MAX ? globalFailures[0] + GLOBAL_WINDOW_MS - now : 0;
  return Math.max(own, global);
}

/** Records a wrong password; returns the lockout length if this one triggered it. */
export function recordLoginFailure(key: string, now = Date.now()) {
  globalFailures.push(now);
  const e = clients.get(key) ?? { failures: [], lockedUntil: 0 };
  e.failures = e.failures.filter((t) => now - t < WINDOW_MS);
  e.failures.push(now);
  if (e.failures.length >= MAX_FAILURES) {
    e.lockedUntil = now + LOCK_MS;
    e.failures = [];
  }
  clients.set(key, e);
  return loginBlockedFor(key, now);
}

export function recordLoginSuccess(key: string) {
  clients.delete(key);
}
