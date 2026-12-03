import Link from "next/link";
import { getPublishedPosts } from "@/lib/posts";
import { formatDate } from "@/lib/format";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const posts = await getPublishedPosts();

  return (
    <>
      <section className="hero">
        <h1>BarTech</h1>
        <p>Notes, guides and stories about technology.</p>
      </section>

      {posts.length === 0 ? (
        <p className="empty">
          No posts yet.{" "}
          {(await isAdmin()) && <Link href="/admin/new">Write the first one</Link>}
        </p>
      ) : (
        <div className="post-grid">
          {posts.map((post) => (
            <Link key={post.id} href={`/posts/${post.slug}`} className="post-card">
              {post.coverImage ? (
                <img src={post.coverImage} alt="" className="post-card-image" />
              ) : (
                <div className="post-card-image placeholder">BarTech</div>
              )}
              <div className="post-card-body">
                <time>{formatDate(post.createdAt)}</time>
                <h2>{post.title}</h2>
                {post.excerpt && <p>{post.excerpt}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
