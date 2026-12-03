import "server-only";
import { promises as fs } from "node:fs";
import { PAGES_DIR, pagePath } from "./storage";
import { getSettings } from "./settings";
import type { Lang } from "./i18n";

export type AboutPage = {
  title: string;
  /** Optional profile photo shown next to the title. */
  photo: string | null;
  content: string; // Markdown
  updatedAt: string | null; // null until first saved
};

/** Shown until the About page is edited in the admin panel, in the blog's language. */
export function defaultAbout(siteName: string, lang: Lang): AboutPage {
  if (lang === "pl") {
    return {
      title: `O ${siteName}`,
      photo: null,
      content: `${siteName} to blog o technologii: notatki, poradniki i historie z tworzenia rzeczy w kodzie.

## Co tu znajdziesz

- Praktyczne poradniki
- Notatki o narzędziach, frameworkach i sprzęcie
- Historie z prawdziwych projektów

## Kontakt

Śledź nowe wpisy przez [kanał RSS](/feed.xml).`,
      updatedAt: null,
    };
  }
  return {
    title: `About ${siteName}`,
    photo: null,
    content: `${siteName} is a blog about technology: notes, guides and stories from building things with code.

## What you'll find here

- Practical guides and tutorials
- Notes on tools, frameworks and gear
- Stories from real projects

## Get in touch

Follow along with the [RSS feed](/feed.xml).`,
    updatedAt: null,
  };
}

const FILE = () => pagePath("about.json");

export async function getAboutPage(): Promise<AboutPage> {
  const { siteName, language } = await getSettings();
  const fallback = defaultAbout(siteName, language);
  try {
    return { ...fallback, ...JSON.parse(await fs.readFile(FILE(), "utf8")) };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw err;
  }
}

export async function saveAboutPage(page: Omit<AboutPage, "updatedAt">) {
  await fs.mkdir(PAGES_DIR, { recursive: true });
  const saved: AboutPage = { ...page, updatedAt: new Date().toISOString() };
  const tmp = `${FILE()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(saved, null, 2));
  await fs.rename(tmp, FILE()); // atomic replace
  return saved;
}
