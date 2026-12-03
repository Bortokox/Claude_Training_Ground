import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { normalizeNewlines, parseTags } from "@/lib/format";
import { autosavePost } from "@/lib/posts";

const MAX_CONTENT_CHARS = 1_000_000;
const ID_RE = /^[a-f0-9-]{36}$/;

/**
 * Autosave endpoint for the post editor. A plain route (not a server action)
 * so the editor can also send a last save with navigator.sendBeacon when the
 * page is closed.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const str = (key: string) => (typeof body[key] === "string" ? (body[key] as string) : "");
  const id = str("id") || null;
  const coverImage = str("coverImage").trim();
  const content = normalizeNewlines(str("content"));

  if (id && !ID_RE.test(id)) return NextResponse.json({ error: "Invalid post id" }, { status: 400 });
  if (coverImage && !coverImage.startsWith("/uploads/")) {
    return NextResponse.json({ error: "Invalid cover image" }, { status: 400 });
  }
  if (content.length > MAX_CONTENT_CHARS) return NextResponse.json({ error: "Post is too long" }, { status: 413 });

  try {
    const result = await autosavePost(id, {
      title: str("title").trim().slice(0, 300),
      excerpt: str("excerpt").trim().slice(0, 1000),
      content,
      coverImage: coverImage || null,
      tags: parseTags(str("tags")),
    });
    // Drafts can be previewed by the admin, so refresh cached pages.
    if (result.mode === "draft") revalidatePath("/", "layout");
    return NextResponse.json({ id: result.post.id, slug: result.post.slug, mode: result.mode, savedAt: result.savedAt });
  } catch (err) {
    const message = (err as Error).message;
    return NextResponse.json({ error: message }, { status: message === "Post not found" ? 404 : 500 });
  }
}
