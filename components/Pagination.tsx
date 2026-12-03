import Link from "next/link";
import { pageNumbers } from "@/lib/pagination";

/** "← Newer · 1 2 3 · Older →" links under a list of posts. */
export default function Pagination({ page, pages, basePath }: { page: number; pages: number; basePath: string }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? basePath : `${basePath}?page=${n}`);
  return (
    <nav className="pagination" aria-label="Pages">
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn" rel="prev">
          ← Newer
        </Link>
      ) : (
        <span className="btn disabled" aria-hidden="true">← Newer</span>
      )}
      <ol>
        {pageNumbers(page, pages).map((n, i) =>
          n === null ? (
            <li key={`gap${i}`} className="gap" aria-hidden="true">…</li>
          ) : (
            <li key={n}>
              <Link href={href(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`}>
                {n}
              </Link>
            </li>
          ),
        )}
      </ol>
      <span className="page-count">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className="btn" rel="next">
          Older →
        </Link>
      ) : (
        <span className="btn disabled" aria-hidden="true">Older →</span>
      )}
    </nav>
  );
}
