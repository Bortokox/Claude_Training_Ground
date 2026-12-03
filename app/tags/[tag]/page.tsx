import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllTags, getPostsByTag } from "@/lib/posts";
import PostCard from "@/components/PostCard";
import Pagination from "@/components/Pagination";
import { paginate } from "@/lib/pagination";
import { getLocale } from "@/lib/settings";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ tag: string }>; searchParams: Promise<{ page?: string | string[] }> };

async function findTag(slug: string) {
  return (await getAllTags()).find((t) => t.slug === slug) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await findTag((await params).tag);
  const { settings, t } = await getLocale();
  return tag ? { title: `#${tag.name}`, description: t.tagDescription(tag.name, settings.siteName) } : {};
}

export default async function TagPage({ params, searchParams }: Props) {
  const slug = (await params).tag;
  const tag = await findTag(slug);
  if (!tag) notFound();
  const allPosts = await getPostsByTag(slug);
  const result = paginate(allPosts, (await searchParams).page);
  if (!result) notFound();
  const { items: posts, page, pages } = result;
  const { t } = await getLocale();

  return (
    <>
      <section className="hero">
        <Link href="/" className="back">
          {t.allPosts}
        </Link>
        <h1>#{tag.name}</h1>
        <p>
          {t.postCount(allPosts.length)}
          {page > 1 && ` · ${t.pageOf(page, pages)}`}
        </p>
      </section>
      <div className="post-grid">
        {posts.map((post, i) => (
          <PostCard key={post.id} post={post} preload={i < 3} />
        ))}
      </div>
      <Pagination page={page} pages={pages} basePath={`/tags/${slug}`} />
    </>
  );
}
