import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPosts } from "@/lib/posts";
import { formatDate } from "@/lib/format";
import { deletePost, logout } from "./actions";
import ConfirmButton from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const posts = await getAllPosts();

  return (
    <div className="admin">
      <div className="admin-bar">
        <h1>Posts</h1>
        <div className="actions">
          <Link href="/admin/new" className="btn primary">
            + New post
          </Link>
          <Link href="/admin/about" className="btn">
            Edit About page
          </Link>
          <form action={logout}>
            <button className="btn">Log out</button>
          </form>
        </div>
      </div>

      {posts.length === 0 ? (
        <p className="empty">No posts yet — create your first one.</p>
      ) : (
        <table className="post-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Published</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>
                  <Link href={`/admin/edit/${post.id}`}>{post.title || <em className="untitled">(untitled)</em>}</Link>
                </td>
                <td>
                  <span className={`badge ${post.published ? "published" : "draft"}`}>
                    {post.published ? "Published" : "Draft"}
                  </span>
                  {post.pendingChanges && (
                    <span className="badge pending" title="Autosaved edits that aren't live yet">
                      Unsaved edits
                    </span>
                  )}
                </td>
                <td>
                  {post.published && post.publishedAt ? (
                    formatDate(post.publishedAt)
                  ) : (
                    <span className="muted" title={`Started ${formatDate(post.createdAt)}`}>
                      Not published
                    </span>
                  )}
                </td>
                <td className="row-actions">
                  <Link href={`/posts/${post.slug}`}>View</Link>
                  <Link href={`/admin/edit/${post.id}`}>Edit</Link>
                  <form action={deletePost}>
                    <input type="hidden" name="id" value={post.id} />
                    <ConfirmButton message={`Delete "${post.title || "untitled draft"}"?`}>Delete</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
