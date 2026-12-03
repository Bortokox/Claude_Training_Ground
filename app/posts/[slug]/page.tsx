import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/components/Markdown";
import BlogImage from "@/components/BlogImage";
import TagList from "@/components/TagList";
import PostCard from "@/components/PostCard";
import ReadingProgress from "@/components/ReadingProgress";
import TableOfContents from "@/components/TableOfContents";
import { extractHeadings } from "@/lib/toc";
import { getPostBySlug, getRelatedPosts, postDate } from "@/lib/posts";
import { isAdmin } from "@/lib/auth";
import { formatDate, readingTime } from "@/lib/format";
import { FEED_ALTERNATE } from "@/lib/site";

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
  if (!post) return {};
  const images = post.coverImage ? [{ url: post.coverImage, alt: post.title }] : undefined;
  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: { canonical: `/posts/${post.slug}`, types: FEED_ALTERNATE },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt || undefined,
      url: `/posts/${post.slug}`,
      publishedTime: postDate(post),
      modifiedTime: post.updatedAt,
      tags: post.tags,
      images,
    },
    twitter: {
      card: post.coverImage ? "summary_large_image" : "summary",
      title: post.title,
      description: post.excerpt || undefined,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await load((await params).slug);
  if (!post) notFound();
  const related = await getRelatedPosts(post);
  const headings = extractHeadings(post.content);
  const showToc = headings.length >= 2;

  return (
    <>
      <ReadingProgress targetId="article" />
      <div className={`post-layout ${showToc ? "has-toc" : ""}`}>
        <article className="post" id="article">
          <Link href="/" className="back">
            ← All posts
          </Link>
          {!post.published && <p className="badge draft">Draft — only you can see this</p>}
          <h1>{post.title}</h1>
          <p className="meta">
            <time dateTime={postDate(post)}>{formatDate(postDate(post))}</time> · {readingTime(post.content)}
          </p>
          <TagList tags={post.tags} />
          {post.coverImage && (
            <BlogImage src={post.coverImage} alt="" className="post-cover" preload sizes="(max-width: 760px) 100vw, 720px" />
          )}
          {showToc && <TableOfContents headings={headings} variant="inline" />}
          <Markdown>{post.content}</Markdown>
        </article>
        {showToc && (
          <aside className="post-aside">
            <TableOfContents headings={headings} variant="sidebar" />
          </aside>
        )}
      </div>

      {related.posts.length > 0 && (
        <section className="related" aria-labelledby="related-heading">
          <h2 id="related-heading">{related.byTags ? "Related posts" : "More from BarTech"}</h2>
          <div className="post-grid">
            {related.posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
