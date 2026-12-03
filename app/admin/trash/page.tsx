import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getTrash, purgeExpiredTrash, TRASH_DAYS } from "@/lib/trash";
import { getAllPosts } from "@/lib/posts";
import { formatDate } from "@/lib/format";
import { deletePostForever, emptyTrash, restorePost } from "../actions";
import ConfirmButton from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Recycle bin" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ restored?: string }> };

export default async function TrashPage({ searchParams }: Props) {
  await requireAdmin();
  await purgeExpiredTrash();
  const trash = await getTrash();
  const restoredId = (await searchParams).restored;
  const restored = restoredId ? (await getAllPosts()).find((p) => p.id === restoredId) : undefined;

  return (
    <div className="admin">
      <div className="admin-bar">
        <h1>Recycle bin</h1>
        <div className="actions">
          <Link href="/admin" className="btn">
            ← Posts
          </Link>
          {trash.length > 0 && (
            <form action={emptyTrash}>
              <ConfirmButton
                className="btn danger"
                message={`Delete all ${trash.length} posts in the recycle bin forever? Their photos are deleted too, unless another post uses them. This can't be undone.`}
              >
                Empty bin
              </ConfirmButton>
            </form>
          )}
        </div>
      </div>

      <p className="muted">
        Deleted posts stay here for {TRASH_DAYS} days, hidden from readers. Restore one to put it back exactly as it was
        (published posts go live again). After {TRASH_DAYS} days they&apos;re deleted for good, with any photos no other post
        uses.
      </p>

      {restored && (
        <div className="notice success" role="status">
          <p>
            Restored <Link href={`/admin/edit/${restored.id}`}>{restored.title || "(untitled)"}</Link>
            {restored.published ? ". It's live again." : " as a draft."}
          </p>
        </div>
      )}

      {trash.length === 0 ? (
        <p className="empty">The recycle bin is empty.</p>
      ) : (
        <table className="post-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Was</th>
              <th>Deleted</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {trash.map(({ post, deletedAt, expiresAt }) => (
              <tr key={post.id}>
                <td className="cell-title">{post.title || <em className="untitled">(untitled)</em>}</td>
                <td className="cell-status">
                  <span className={`badge ${post.published ? "published" : "draft"}`}>{post.published ? "Published" : "Draft"}</span>
                </td>
                <td className="cell-date" title={`Deleted for good on ${formatDate(expiresAt)}`}>
                  {formatDate(deletedAt)}
                </td>
                <td className="row-actions">
                  <form action={restorePost}>
                    <input type="hidden" name="id" value={post.id} />
                    <input type="hidden" name="from" value="trash" />
                    <button type="submit" className="link-button">
                      Restore
                    </button>
                  </form>
                  <form action={deletePostForever}>
                    <input type="hidden" name="id" value={post.id} />
                    <ConfirmButton message={`Delete "${post.title || "untitled draft"}" forever? This can't be undone.`}>
                      Delete forever
                    </ConfirmButton>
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
