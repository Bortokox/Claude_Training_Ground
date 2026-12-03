import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { paginate } from "@/lib/pagination";
import Pagination from "@/components/Pagination";
import { getAllTags, getPublishedPosts } from "@/lib/posts";
import { isAdmin } from "@/lib/auth";
import PostCard from "@/components/PostCard";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ page?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = Number((await searchParams).page);
  // Later pages get their own title; page 1 keeps the site's default one.
  return page > 1 ? { title: `All posts, page ${page}` } : {};
}

export default async function HomePage({ searchParams }: Props) {
  const [allPosts, tags] = await Promise.all([getPublishedPosts(), getAllTags()]);
  const result = paginate(allPosts, (await searchParams).page);
  if (!result) notFound();
  const { items: posts, page, pages } = result;

  return (
    <>
      <section className="hero">
        <h1>BarTech</h1>
        <p>
          Notes, guides and stories about technology.
          {page > 1 && <span className="page-note"> · Page {page} of {pages}</span>}
        </p>
      </section>

      {tags.length > 0 && (
        <nav className="tag-bar" aria-label="Tags">
          {tags.map((t) => (
            <Link key={t.slug} href={`/tags/${t.slug}`} className="tag">
              #{t.name} <span>{t.count}</span>
            </Link>
          ))}
        </nav>
      )}

      {posts.length === 0 ? (
        <p className="empty">
          No posts yet.{" "}
          {(await isAdmin()) && <Link href="/admin/new">Write the first one</Link>}
        </p>
      ) : (
        <div className="post-grid">
          {posts.map((post, i) => (
            <PostCard key={post.id} post={post} preload={i < 3} />
          ))}
        </div>
      )}
      <Pagination page={page} pages={pages} basePath="/" />
    </>
  );
}
