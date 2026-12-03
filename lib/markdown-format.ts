/**
 * Text operations behind the editor's formatting toolbar. Each takes the
 * text and the current selection and returns one replacement, plus where the
 * selection should be afterwards. No browser code here, so it's easy to test.
 *
 * Most buttons toggle: pressing Bold on bold text makes it plain again.
 */

export type Selection = { text: string; start: number; end: number };
/** Replace text[from..to] with `insert`, then select selStart..selEnd (positions in the new text). */
export type TextEdit = { from: number; to: number; insert: string; selStart: number; selEnd: number };

export type FormatAction = "bold" | "italic" | "h2" | "h3" | "link" | "bullets" | "numbers" | "quote" | "code";

export function applyFormat(action: FormatAction, sel: Selection): TextEdit {
  switch (action) {
    case "bold":
      return wrap(sel, "**", "bold text");
    case "italic":
      return wrap(sel, "_", "italic text");
    case "h2":
      return heading(sel, 2);
    case "h3":
      return heading(sel, 3);
    case "link":
      return link(sel);
    case "bullets":
      return prefixLines(sel, "bullets");
    case "numbers":
      return prefixLines(sel, "numbers");
    case "quote":
      return prefixLines(sel, "quote");
    case "code":
      return code(sel);
  }
}

/** Puts `marker` around the selection, or removes it if it's already there. */
export function wrap({ text, start, end }: Selection, marker: string, placeholder: string): TextEdit {
  const m = marker.length;
  const selected = text.slice(start, end);

  // Already wrapped, with the markers just outside the selection: unwrap.
  if (text.slice(start - m, start) === marker && text.slice(end, end + m) === marker && !(marker === "_" && text[start - 2] === "_")) {
    return { from: start - m, to: end + m, insert: selected, selStart: start - m, selEnd: end - m };
  }
  // The selection includes the markers: unwrap.
  if (selected.length >= 2 * m && selected.startsWith(marker) && selected.endsWith(marker)) {
    const inner = selected.slice(m, -m);
    return { from: start, to: end, insert: inner, selStart: start, selEnd: start + inner.length };
  }

  // Keep surrounding spaces outside the markers ("**word** ", not "**word **"),
  // which Markdown wouldn't treat as bold.
  const lead = selected.match(/^\s*/)![0];
  const trail = selected.slice(lead.length).match(/\s*$/)![0];
  const core = selected.slice(lead.length, selected.length - trail.length) || placeholder;
  const insert = lead + marker + core + marker + trail;
  const selStart = start + lead.length + m;
  return { from: start, to: end, insert, selStart, selEnd: selStart + core.length };
}

/** The whole lines the selection touches. */
function lineRange({ text, start, end }: Selection) {
  // A selection ending at the very start of a line doesn't include that line.
  const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const from = text.lastIndexOf("\n", start - 1) + 1;
  let to = text.indexOf("\n", last);
  if (to === -1) to = text.length;
  return { from, to, lines: text.slice(from, to).split("\n") };
}

function replaceLines(sel: Selection, from: number, to: number, lines: string[]): TextEdit {
  const insert = lines.join("\n");
  // A plain cursor ends up at the end of its line; a selection keeps covering the lines.
  if (sel.start === sel.end && lines.length === 1) {
    return { from, to, insert, selStart: from + insert.length, selEnd: from + insert.length };
  }
  return { from, to, insert, selStart: from, selEnd: from + insert.length };
}

const HEADING_RE = /^#{1,6}\s+/;
const BULLET_RE = /^(\s*)[-*+]\s+/;
const NUMBER_RE = /^(\s*)\d+[.)]\s+/;
const QUOTE_RE = /^>\s?/;

export function heading(sel: Selection, level: number): TextEdit {
  const { from, to, lines } = lineRange(sel);
  const marks = "#".repeat(level) + " ";
  const already = lines.every((l) => !l.trim() || l.startsWith(marks));
  const out = lines.map((l) => {
    if (!l.trim() && lines.length > 1) return l;
    const plain = l.replace(HEADING_RE, "");
    return already ? plain : marks + plain;
  });
  return replaceLines(sel, from, to, out);
}

export function prefixLines(sel: Selection, kind: "bullets" | "numbers" | "quote"): TextEdit {
  const { from, to, lines } = lineRange(sel);
  const re = kind === "bullets" ? BULLET_RE : kind === "numbers" ? NUMBER_RE : QUOTE_RE;
  const content = lines.filter((l) => l.trim());
  const already = content.length > 0 && content.every((l) => re.test(l));

  let n = 0;
  const out = lines.map((l) => {
    if (!l.trim() && lines.length > 1) return l;
    if (already) return kind === "quote" ? l.replace(re, "") : l.replace(re, "$1");
    // Switching between list kinds replaces the old marker.
    const plain = l.replace(BULLET_RE, "$1").replace(NUMBER_RE, "$1");
    const indent = plain.match(/^\s*/)![0];
    const body = plain.slice(indent.length);
    if (kind === "quote") return "> " + l;
    return indent + (kind === "bullets" ? "- " : `${++n}. `) + body;
  });
  return replaceLines(sel, from, to, out);
}

export function link({ text, start, end }: Selection): TextEdit {
  const selected = text.slice(start, end).trim();
  if (/^https?:\/\/\S+$/.test(selected)) {
    // A pasted address: turn it into a link and select the text to type over.
    const label = "link text";
    const insert = `[${label}](${selected})`;
    return { from: start, to: end, insert, selStart: start + 1, selEnd: start + 1 + label.length };
  }
  const label = selected || "link text";
  const insert = `[${label}](https://)`;
  // With text selected, select "https://" so the address can be pasted over it.
  const urlStart = start + label.length + 3;
  return selected
    ? { from: start, to: end, insert, selStart: urlStart, selEnd: urlStart + "https://".length }
    : { from: start, to: end, insert, selStart: start + 1, selEnd: start + 1 + label.length };
}

export function code(sel: Selection): TextEdit {
  const { text, start, end } = sel;
  const selected = text.slice(start, end);
  const atLineStart = start === 0 || text[start - 1] === "\n";
  const lineEnd = text.indexOf("\n", end) === -1 ? text.length : text.indexOf("\n", end);
  const emptyLine = start === end && atLineStart && lineEnd === end;

  if (!selected.includes("\n") && !emptyLine) return wrap(sel, "`", "code");

  // Several lines (or an empty line): a fenced code block on lines of its own.
  const body = selected.replace(/\n$/, "") || "code";
  const before = atLineStart ? "" : "\n";
  const after = text[end] === undefined || text[end] === "\n" ? "" : "\n";
  const insert = `${before}\`\`\`\n${body}\n\`\`\`${after}`;
  const selStart = start + before.length + 4;
  return { from: start, to: end, insert, selStart, selEnd: selStart + body.length };
}

/**
 * Enter inside a list or quote continues it with the next marker. Enter on an
 * empty item ends the list instead. Returns null when Enter should behave normally.
 */
export function continueList({ text, start, end }: Selection): TextEdit | null {
  if (start !== end) return null;
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const line = text.slice(lineStart, start);
  const m = line.match(/^(\s*)([-*+]|(\d+)[.)]|>)(\s+)(\[[ xX]\]\s+)?/);
  if (!m) return null;
  // Only when the cursor is at the end of the item, not in the middle of a line.
  const rest = text.slice(start, text.indexOf("\n", start) === -1 ? text.length : text.indexOf("\n", start));
  if (rest.trim()) return null;

  if (line.length === m[0].length) {
    // Empty item: remove its marker and end the list with a blank line, so the
    // next paragraph isn't read as part of the last item.
    return { from: lineStart, to: start, insert: "\n", selStart: lineStart + 1, selEnd: lineStart + 1 };
  }
  const [, indent, marker, num, space, task] = m;
  const next = num ? `${Number(num) + 1}${marker.slice(num.length)}` : marker;
  const insert = `\n${indent}${next}${space}${task ? "[ ] " : ""}`;
  return { from: start, to: end, insert, selStart: start + insert.length, selEnd: start + insert.length };
}

// ---------------------------------------------------------------------------
// Photo descriptions (alt text)
// ---------------------------------------------------------------------------

const IMAGE_RE = /!\[([^\]\n]*)\]\(([^)\s]+)((?:\s+"[^"\n]*")?)\)/g;

export type MarkdownImage = { alt: string; url: string };

/** Photos in a post, in order. Upload placeholders (no address yet) are skipped. */
export function listImages(text: string): MarkdownImage[] {
  return [...text.matchAll(IMAGE_RE)].map((m) => ({ alt: m[1], url: m[2] }));
}

/** Sets the description of the nth photo (counting as listImages does). */
export function setImageAlt(text: string, nth: number, alt: string) {
  const clean = alt.replace(/[\r\n]+/g, " ").replace(/[[\]]/g, "");
  let i = 0;
  return text.replace(IMAGE_RE, (whole, _alt, url, title) => (i++ === nth ? `![${clean}](${url}${title})` : whole));
}

/**
 * True for descriptions that are really camera or screenshot file names
 * ("IMG_2034", "DSC01234", "Screenshot 2026-12-03 at 10.15"), which mean
 * nothing to someone using a screen reader.
 */
export function looksLikeFileName(alt: string) {
  const a = alt.trim();
  if (!a) return true;
  if (/^(img|dsc|dscn|dcim|pxl|mvimg|gopr|photo|image|picture|pic|screenshot|screen shot|zrzut ekranu|capture|untitled|whatsapp image|signal)(?![a-z])[\s_-]*[\d\s_.:-]*(at[\s\d._:-]*)?(am|pm)?\s*(\(\d+\))?$/i.test(a)) return true;
  if (/^[\w-]*\d{5,}[\w-]*$/.test(a)) return true; // long digit runs: 20261203_101500, 1701600000
  if (/^[a-f0-9-]{20,}$/i.test(a)) return true; // random ids
  return false;
}
