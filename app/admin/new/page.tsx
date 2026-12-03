import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import PostEditor from "@/components/PostEditor";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage() {
  await requireAdmin();
  return (
    <div className="admin">
      <h1>New post</h1>
      <PostEditor />
    </div>
  );
}
