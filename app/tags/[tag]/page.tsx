import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllTags, getPostsByTag } from "@/lib/posts";
import PostCard from "@/components/PostCard";
import Pagination from "@/components/Pagination";
import { paginate } from "@/lib/pagination";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ tag: string }>; searchParams: Promise<{ page?: string | string[] }> };

async function findTag(slug: string) {
  return (await getAllTags()).find((t) => t.slug === slug) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await findTag((await params).tag);
  return tag ? { title: `#${tag.name}`, description: `Posts tagged #${tag.name} on BarTech.` } : {};
}

export default async function TagPage({ params, searchParams }: Props) {
  const slug = (await params).tag;
  const tag = await findTag(slug);
  if (!tag) notFound();
  const allPosts = await getPostsByTag(slug);
  const result = paginate(allPosts, (await searchParams).page);
  if (!result) notFound();
  const { items: posts, page, pages } = result;

  return (
    <>
      <section className="hero">
        <Link href="/" className="back">
          ← All posts
        </Link>
        <h1>#{tag.name}</h1>
        <p>
          {allPosts.length} {allPosts.length === 1 ? "post" : "posts"}
          {page > 1 && ` · page ${page} of ${pages}`}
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
