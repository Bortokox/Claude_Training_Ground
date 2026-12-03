export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function slugify(text: string) {
  return (
    text
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "post"
  );
}

const WORDS_PER_MINUTE = 220;

/** Readable text of a Markdown document (images dropped, link text kept). */
export function plainText(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> their text
    .replace(/^```.*$/gm, " ") // code fences (code itself is kept)
    .replace(/[#>*_`~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingTime(markdown: string) {
  // Code blocks are skimmed, not read.
  const words = plainText(markdown.replace(/```[\s\S]*?```/g, " ")).split(" ").filter(Boolean).length;
  return `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min read`;
}

/** "React, next.js , react" -> ["React", "next.js"] (deduplicated by slug) */
export function parseTags(input: string) {
  const seen = new Set<string>();
  return input
    .split(",")
    .map((t) => t.trim().replace(/\s+/g, " ").slice(0, 40))
    .filter((t) => {
      const key = slugify(t);
      if (!t || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 10);
}

/** Browsers submit text-box line breaks as "\r\n"; store plain "\n" everywhere. */
export const normalizeNewlines = (text: string) => text.replace(/\r\n?/g, "\n");
