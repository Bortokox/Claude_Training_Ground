import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/components/Markdown";
import { getPostBySlug } from "@/lib/posts";
import { isAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const post = await getPostBySlug(slug);
  // Drafts are only visible to the logged-in admin (handy for previewing).
  if (!post || (!post.published && !(await isAdmin()))) return null;
  return post;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load((await params).slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function PostPage({ params }: Props) {
  const post = await load((await params).slug);
  if (!post) notFound();

  return (
    <article className="post">
      <Link href="/" className="back">
        ← All posts
      </Link>
      {!post.published && <p className="badge draft">Draft — only you can see this</p>}
      <h1>{post.title}</h1>
      <time>{formatDate(post.createdAt)}</time>
      {post.coverImage && <img src={post.coverImage} alt="" className="post-cover" />}
      <Markdown>{post.content}</Markdown>
    </article>
  );
}
