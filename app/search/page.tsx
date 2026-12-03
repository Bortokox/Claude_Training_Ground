import type { Metadata } from "next";
import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import Highlight from "@/components/Highlight";
import TagList from "@/components/TagList";
import { getAllTags, postDate, searchPosts } from "@/lib/posts";
import { formatDate, readingTime } from "@/lib/format";
import { snippet } from "@/lib/search";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = String((await searchParams).q ?? "").trim();
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const raw = (await searchParams).q;
  const query = String(Array.isArray(raw) ? raw[0] : (raw ?? "")).slice(0, 200);
  const { terms, results } = await searchPosts(query);

  return (
    <div className="search-page">
      <h1>Search</h1>
      <SearchBox initialQuery={query} />

      {terms.length === 0 ? (
        <BrowseTags />
      ) : results.length === 0 ? (
        <p className="empty">
          No posts match <strong>“{query}”</strong>. Try fewer or different words.
        </p>
      ) : (
        <>
          <p className="result-count" aria-live="polite">
            {results.length} {results.length === 1 ? "result" : "results"} for <strong>“{query}”</strong>
          </p>
          <ol className="search-results">
            {results.map(({ post, text }) => (
              <li key={post.id} className="search-result">
                <p className="meta">
                  <time dateTime={postDate(post)}>{formatDate(postDate(post))}</time> · {readingTime(post.content)}
                </p>
                <h2>
                  <Link href={`/posts/${post.slug}`}>
                    <Highlight text={post.title} terms={terms} />
                  </Link>
                </h2>
                <p>
                  <Highlight text={snippet(text || post.excerpt, terms)} terms={terms} />
                </p>
                <TagList tags={post.tags} />
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

async function BrowseTags() {
  const tags = await getAllTags();
  if (tags.length === 0) return null;
  return (
    <div className="browse-tags">
      <p className="meta">Or browse by tag</p>
      <nav className="tag-bar" aria-label="Tags">
        {tags.map((t) => (
          <Link key={t.slug} href={`/tags/${t.slug}`} className="tag">
            #{t.name} <span>{t.count}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
