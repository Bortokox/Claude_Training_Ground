import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPosts, getBrokenPostFiles } from "@/lib/posts";
import { formatDate } from "@/lib/format";
import { deletePost, logout } from "./actions";
import ConfirmButton from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const [posts, broken] = await Promise.all([getAllPosts(), getBrokenPostFiles()]);

  return (
    <div className="admin">
      <div className="admin-bar">
        <h1>Posts</h1>
        <div className="actions">
          <Link href="/admin/new" className="btn primary">
            + New post
          </Link>
          <Link href="/admin/about" className="btn">
            <span className="wide-only">Edit&nbsp;</span>About<span className="wide-only">&nbsp;page</span>
          </Link>
          <form action={logout}>
            <button className="btn">Log out</button>
          </form>
        </div>
      </div>

      {broken.length > 0 && (
        <div className="notice warning" role="alert">
          <p>
            <strong>
              {broken.length === 1 ? "1 post file couldn't be read" : `${broken.length} post files couldn't be read`}
            </strong>{" "}
            and {broken.length === 1 ? "is" : "are"} hidden from the site. The rest of the blog works normally. Open the
            file in a text editor and fix it (usually a missing comma or quote), or restore it from a backup:
          </p>
          <ul>
            {broken.map((b) => (
              <li key={b.file}>
                <code>data/posts/{b.file}</code> — {b.error}
              </li>
            ))}
          </ul>
        </div>
      )}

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
                <td className="cell-title">
                  <Link href={`/admin/edit/${post.id}`}>{post.title || <em className="untitled">(untitled)</em>}</Link>
                </td>
                <td className="cell-status">
                  <span className={`badge ${post.published ? "published" : "draft"}`}>
                    {post.published ? "Published" : "Draft"}
                  </span>
                  {post.pendingChanges && (
                    <span className="badge pending" title="Autosaved edits that aren't live yet">
                      Unsaved edits
                    </span>
                  )}
                </td>
                <td className="cell-date">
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
