import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPostById } from "@/lib/posts";
import PostEditor from "@/components/PostEditor";

export const metadata: Metadata = { title: "Edit post" };
export const dynamic = "force-dynamic";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const post = await getPostById((await params).id);
  if (!post) notFound();
  return (
    <div className="admin">
      <h1>Edit post</h1>
      <PostEditor post={post} />
    </div>
  );
}
