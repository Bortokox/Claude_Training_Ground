import "server-only";
import { headers } from "next/headers";


/**
 * The blog's public address, without a trailing slash. Uses SITE_URL when set,
 * otherwise the address the current request came in on.
 */
export async function getSiteUrl() {
  const fromEnv = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const local = /^(localhost|127\.|\[::1\])/.test(host);
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}

/** RSS autodiscovery entry for `alternates.types`. Pages that set their own
 * `alternates` (e.g. a canonical URL) must include it too: Next.js replaces,
 * not merges, that field. */
export const feedAlternate = (siteName: string) => ({ "application/rss+xml": [{ url: "/feed.xml", title: siteName }] });

/** "BarTech" -> ["Bar", "Tech"], so the logo can color the second word. */
export function splitLogo(name: string): [string, string] {
  const m = name.match(/^(.+?)([A-Z][^A-Z\s]*)$/) ?? name.match(/^(.+\s)(\S+)$/);
  return m ? [m[1], m[2]] : [name, ""];
}
