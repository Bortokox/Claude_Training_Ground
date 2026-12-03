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

export function readingTime(markdown: string) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ") // code blocks are skimmed, not read
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/[#>*_`~\-[\]()]/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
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
