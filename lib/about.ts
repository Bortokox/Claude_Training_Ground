import "server-only";
import { promises as fs } from "node:fs";
import { PAGES_DIR, pagePath } from "./storage";

export type AboutPage = {
  title: string;
  /** Optional profile photo shown next to the title. */
  photo: string | null;
  content: string; // Markdown
  updatedAt: string | null; // null until first saved
};

/** Shown until the About page is edited in the admin panel. */
export const DEFAULT_ABOUT: AboutPage = {
  title: "About BarTech",
  photo: null,
  content: `BarTech is a blog about technology: notes, guides and stories from building things with code.

## What you'll find here

- Practical guides and tutorials
- Notes on tools, frameworks and gear
- Stories from real projects

## Get in touch

Follow along with the [RSS feed](/feed.xml).`,
  updatedAt: null,
};

const FILE = () => pagePath("about.json");

export async function getAboutPage(): Promise<AboutPage> {
  try {
    return { ...DEFAULT_ABOUT, ...JSON.parse(await fs.readFile(FILE(), "utf8")) };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return DEFAULT_ABOUT;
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
