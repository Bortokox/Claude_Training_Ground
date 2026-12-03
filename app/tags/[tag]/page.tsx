import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllTags, getPostsByTag } from "@/lib/posts";
import PostCard from "@/components/PostCard";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ tag: string }> };

async function findTag(slug: string) {
  return (await getAllTags()).find((t) => t.slug === slug) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await findTag((await params).tag);
  return tag ? { title: `#${tag.name}`, description: `Posts tagged #${tag.name} on BarTech.` } : {};
}

export default async function TagPage({ params }: Props) {
  const slug = (await params).tag;
  const tag = await findTag(slug);
  if (!tag) notFound();
  const posts = await getPostsByTag(slug);

  return (
    <>
      <section className="hero">
        <Link href="/" className="back">
          ← All posts
        </Link>
        <h1>#{tag.name}</h1>
        <p>
          {posts.length} {posts.length === 1 ? "post" : "posts"}
        </p>
      </section>
      <div className="post-grid">
        {posts.map((post, i) => (
          <PostCard key={post.id} post={post} preload={i < 3} />
        ))}
      </div>
    </>
  );
}
