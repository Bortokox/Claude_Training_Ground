export const POSTS_PER_PAGE = 12;

/**
 * Picks one page of items from a `?page=` value. Returns null for a page that
 * doesn't exist (e.g. ?page=99 or ?page=abc), which should show "Not found".
 */
export function paginate<T>(items: T[], pageParam: string | string[] | undefined, perPage = POSTS_PER_PAGE) {
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const raw = Array.isArray(pageParam) ? pageParam[0] : pageParam;
  if (raw !== undefined && !/^\d+$/.test(raw)) return null;
  const page = raw === undefined ? 1 : Number(raw);
  if (page < 1 || page > pages) return null;
  return { page, pages, total: items.length, items: items.slice((page - 1) * perPage, page * perPage) };
}

/** Page numbers to show, with null for a gap: 1 … 4 5 6 … 10. */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  // Fill a gap of just one page instead of showing "…" for it.
  if (wanted.has(3) && pages >= 3) wanted.add(2);
  if (wanted.has(pages - 2)) wanted.add(pages - 1);
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}
