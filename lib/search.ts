// Pure helpers shared by the search page and its tests; no server-only imports.

/**
 * Lowercases and strips accents one character at a time, keeping the string's
 * length, so positions found in the folded text map back to the original.
 */
export function fold(text: string) {
  let out = "";
  for (const ch of text) {
    let f = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (f.length !== ch.length) f = ch;
    const lower = f.toLowerCase();
    out += lower.length === ch.length ? lower : f;
  }
  return out;
}

/** Search terms from a query: "Next.js  React" -> ["next.js", "react"] */
export function parseQuery(q: string) {
  return [...new Set(fold(q).split(/\s+/).filter((t) => t.length > 0))].slice(0, 8);
}

export type Segment = { text: string; match: boolean };

/** Splits text into plain and matching parts, for <mark> highlighting. */
export function highlight(text: string, terms: string[]): Segment[] {
  const folded = fold(text);
  const marks = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    for (let i = folded.indexOf(term); i !== -1; i = folded.indexOf(term, i + term.length)) {
      marks.fill(true, i, i + term.length);
    }
  }
  const segments: Segment[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = segments[segments.length - 1];
    if (last && last.match === marks[i]) last.text += text[i];
    else segments.push({ text: text[i], match: marks[i] });
  }
  return segments;
}

/** About `length` characters of text around the first matching term. */
export function snippet(text: string, terms: string[], length = 180) {
  const folded = fold(text);
  const hits = terms.map((t) => folded.indexOf(t)).filter((i) => i !== -1);
  if (hits.length === 0) return text.length > length ? text.slice(0, length).replace(/\s+\S*$/, "") + "…" : text;
  const first = Math.min(...hits);
  let start = Math.max(0, first - Math.floor(length / 3));
  if (start > 0) start = text.indexOf(" ", start) + 1 || start; // don't cut a word
  let end = Math.min(text.length, start + length);
  if (end < text.length) end = text.lastIndexOf(" ", end) > first ? text.lastIndexOf(" ", end) : end;
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

function count(haystack: string, term: string) {
  let n = 0;
  for (let i = haystack.indexOf(term); i !== -1; i = haystack.indexOf(term, i + term.length)) n++;
  return n;
}

export type Searchable = { title: string; excerpt: string; tags: string[]; text: string };

/**
 * Relevance score of a document, or 0 if any term is missing.
 * Title matches count most, then tags, the description, and the body.
 */
export function score(doc: Searchable, terms: string[]) {
  const title = fold(doc.title);
  const tags = fold(doc.tags.join(" "));
  const excerpt = fold(doc.excerpt);
  const text = fold(doc.text);
  let total = 0;
  for (const term of terms) {
    const s =
      count(title, term) * 10 +
      count(tags, term) * 6 +
      count(excerpt, term) * 4 +
      Math.min(count(text, term), 10);
    if (s === 0) return 0; // every term must appear somewhere
    total += s;
  }
  return total;
}
