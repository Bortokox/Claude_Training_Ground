import "server-only";
import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

export const SESSION_COOKIE = "bartech_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("Set ADMIN_PASSWORD (and SESSION_SECRET) in your environment.");
  return s;
}

function safeEqual(a: string, b: string) {
  // Hash first so lengths always match and comparison is constant-time.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** Internal route that renders the login form. Never linked or reachable directly. */
export const LOGIN_ROUTE = "/admin/login";

/** The secret public URL of the login page (ADMIN_LOGIN_PATH, e.g. "/my-secret-door"). */
export function getLoginPath() {
  const p = process.env.ADMIN_LOGIN_PATH?.trim().replace(/\/+$/, "");
  return p && p.startsWith("/") && !p.startsWith("/admin") ? p : LOGIN_ROUTE;
}

export function isPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  return Boolean(expected) && safeEqual(password, expected!);
}

export function createSessionToken() {
  const expires = String(Date.now() + MAX_AGE_SECONDS * 1000);
  return `${expires}.${sign(expires)}`;
}

export function verifySessionToken(token: string | undefined) {
  if (!token || !isPasswordConfigured()) return false;
  const [expires, sig] = token.split(".");
  if (!expires || !sig || !safeEqual(sig, sign(expires))) return false;
  return Number(expires) > Date.now();
}

export async function startSession() {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin() {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Use at the top of every admin page and server action. Visitors who are not
 * logged in get a plain 404, so they can't tell the admin panel exists.
 */
export async function requireAdmin() {
  if (!(await isAdmin())) notFound();
}
