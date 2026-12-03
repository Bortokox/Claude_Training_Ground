import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPosts, getBrokenPostFiles, type Post } from "@/lib/posts";
import { getTrash, purgeExpiredTrash, TRASH_DAYS } from "@/lib/trash";
import { formatDate } from "@/lib/format";
import { fold, parseQuery } from "@/lib/search";
import { deletePost, logout, restorePost } from "./actions";
import AdminSearch from "@/components/AdminSearch";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

const FILTERS = {
  all: { label: "All", none: "No posts", test: () => true },
  published: { label: "Published", none: "No published posts", test: (p: Post) => p.published },
  drafts: { label: "Drafts", none: "No drafts", test: (p: Post) => !p.published },
  unsaved: { label: "Unsaved edits", none: "No posts with unsaved edits", test: (p: Post) => Boolean(p.pendingChanges) },
} as const;
type Filter = keyof typeof FILTERS;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Every word must appear in the title or the tags (accents and capitals ignored). */
function matches(post: Post, terms: string[]) {
  const haystack = fold(`${post.title} ${post.tags.join(" ")} ${post.slug}`);
  return terms.every((t) => haystack.includes(t));
}

export default async function AdminPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;
  await purgeExpiredTrash(); // posts binned more than 30 days ago go for good
  const [posts, broken, trash] = await Promise.all([getAllPosts(), getBrokenPostFiles(), getTrash()]);

  const show: Filter = one(params.show) in FILTERS ? (one(params.show) as Filter) : "all";
  const query = one(params.q).slice(0, 100);
  const terms = parseQuery(query);
  const shown = posts.filter((p) => FILTERS[show].test(p) && matches(p, terms));
  const href = (filter: Filter) => {
    const qs = new URLSearchParams();
    if (filter !== "all") qs.set("show", filter);
    if (query) qs.set("q", query);
    return qs.size ? `/admin?${qs}` : "/admin";
  };

  // Just deleted or restored a post: say so, with Undo for a delete.
  const deleted = trash.find((t) => t.post.id === one(params.deleted))?.post;
  const restored = posts.find((p) => p.id === one(params.restored));

  return (
    <div className="admin">
      <div className="admin-bar">
        <h1>Posts</h1>
        <div className="actions">
          <Link href="/admin/new" className="btn primary">
            + New<span className="wide-only"> post</span>
          </Link>
          <Link href="/admin/about" className="btn">
            <span className="wide-only">Edit </span>About<span className="wide-only"> page</span>
          </Link>
          <Link href="/admin/settings" className="btn">
            Settings
          </Link>
          <form action={logout}>
            <button className="btn">Log out</button>
          </form>
        </div>
      </div>

      {deleted && (
        <div className="notice" role="status">
          <p>
            Moved <strong>{deleted.title || "(untitled)"}</strong> to the <Link href="/admin/trash">recycle bin</Link>. You can
            restore it there for {TRASH_DAYS} days.
          </p>
          <form action={restorePost}>
            <input type="hidden" name="id" value={deleted.id} />
            <button className="btn">Undo</button>
          </form>
        </div>
      )}
      {restored && (
        <div className="notice success" role="status">
          <p>
            Restored <strong>{restored.title || "(untitled)"}</strong>
            {restored.published ? ". It's live again." : " as a draft."}
          </p>
        </div>
      )}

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

      {posts.length > 0 && (
        <div className="admin-filters">
          <nav className="filter-tabs" aria-label="Show">
            {(Object.keys(FILTERS) as Filter[]).map((f) => {
              const count = posts.filter(FILTERS[f].test).length;
              if (f === "unsaved" && count === 0) return null;
              return (
                <Link key={f} href={href(f)} aria-current={f === show ? "page" : undefined}>
                  {FILTERS[f].label} <span>{count}</span>
                </Link>
              );
            })}
          </nav>
          <AdminSearch initialQuery={query} />
        </div>
      )}

      {posts.length === 0 ? (
        <p className="empty">No posts yet — create your first one.</p>
      ) : shown.length === 0 ? (
        <p className="empty">
          {FILTERS[show].none}
          {query && (
            <>
              {" "}
              match <strong>“{query}”</strong>
            </>
          )}
          . <Link href="/admin">Show all posts</Link>
        </p>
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
            {shown.map((post) => (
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
                    {/* No "are you sure?": deleted posts go to the recycle bin and the list offers Undo. */}
                    <button type="submit" className="link-button danger">
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="trash-link">
        <Link href="/admin/trash">
          🗑 Recycle bin{trash.length > 0 && ` (${trash.length})`}
        </Link>
      </p>
    </div>
  );
}
