import Link from "next/link";
import { pageNumbers } from "@/lib/pagination";
import { getLocale } from "@/lib/settings";

/** "{t.newer} · 1 2 3 · {t.older}" links under a list of posts. */
export default async function Pagination({ page, pages, basePath }: { page: number; pages: number; basePath: string }) {
  if (pages <= 1) return null;
  const { t } = await getLocale();
  const href = (n: number) => (n === 1 ? basePath : `${basePath}?page=${n}`);
  return (
    <nav className="pagination" aria-label={t.pages}>
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn" rel="prev">
          {t.newer}
        </Link>
      ) : (
        <span className="btn disabled" aria-hidden="true">{t.newer}</span>
      )}
      <ol>
        {pageNumbers(page, pages).map((n, i) =>
          n === null ? (
            <li key={`gap${i}`} className="gap" aria-hidden="true">…</li>
          ) : (
            <li key={n}>
              <Link href={href(n)} aria-current={n === page ? "page" : undefined} aria-label={t.page(n)}>
                {n}
              </Link>
            </li>
          ),
        )}
      </ol>
      <span className="page-count">
        {t.pageOf(page, pages)}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className="btn" rel="next">
          {t.older}
        </Link>
      ) : (
        <span className="btn disabled" aria-hidden="true">{t.older}</span>
      )}
    </nav>
  );
}
