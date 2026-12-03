import "server-only";
import { promises as fs } from "node:fs";
import { cache } from "react";
import { PAGES_DIR, pagePath } from "./storage";
import { dictionary, isLang, type Lang } from "./i18n";

/** Blog-wide settings, edited on the admin Settings page (stored in data/pages/settings.json). */
export type SiteSettings = {
  /** Shown in the logo, page titles, the RSS feed and link previews. */
  siteName: string;
  /** One sentence under the name on the home page; also the description for search engines and the feed. */
  tagline: string;
  /** Language of everything readers see, including dates. */
  language: Lang;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "BarTech",
  tagline: "Notes, guides and stories about technology.",
  language: "en",
};

const FILE = () => pagePath("settings.json");

// Read on almost every request, so kept in memory and re-read only when the file changes.
let cached: { mtimeMs: number; settings: SiteSettings } | null = null;

function clean(raw: Partial<SiteSettings>): SiteSettings {
  return {
    siteName: typeof raw.siteName === "string" && raw.siteName.trim() ? raw.siteName.trim() : DEFAULT_SETTINGS.siteName,
    tagline: typeof raw.tagline === "string" ? raw.tagline.trim() : DEFAULT_SETTINGS.tagline,
    language: isLang(raw.language) ? raw.language : DEFAULT_SETTINGS.language,
  };
}

export async function getSettings(): Promise<SiteSettings> {
  let mtimeMs: number;
  try {
    mtimeMs = (await fs.stat(FILE())).mtimeMs;
  } catch {
    return DEFAULT_SETTINGS; // never saved yet
  }
  if (cached?.mtimeMs === mtimeMs) return cached.settings;
  try {
    const settings = clean(JSON.parse(await fs.readFile(FILE(), "utf8")));
    cached = { mtimeMs, settings };
    return settings;
  } catch (err) {
    // A damaged settings file shouldn't take the blog down.
    console.error(`[settings] Couldn't read settings.json, using defaults: ${(err as Error).message}`);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(input: SiteSettings) {
  const settings = clean(input);
  await fs.mkdir(PAGES_DIR, { recursive: true });
  const tmp = `${FILE()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(settings, null, 2));
  await fs.rename(tmp, FILE());
  cached = { mtimeMs: (await fs.stat(FILE())).mtimeMs, settings };
  return settings;
}

/** Settings plus the reader-facing text in the chosen language, for server components. */
export const getLocale = cache(async () => {
  const settings = await getSettings();
  return { settings, lang: settings.language, t: dictionary(settings.language) };
});
