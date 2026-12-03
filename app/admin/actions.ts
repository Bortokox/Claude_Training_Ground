"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { parseTags } from "@/lib/format";
import { createPost, deletePost as removePost, updatePost, type PostInput } from "@/lib/posts";

export type FormState = { error?: string };

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!checkPassword(String(formData.get("password") ?? ""))) {
    return { error: "Wrong password." };
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/");
}

function readPost(formData: FormData): PostInput | string {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "");
  const coverImage = String(formData.get("coverImage") ?? "").trim();
  if (!title) return "Title is required.";
  if (coverImage && !coverImage.startsWith("/uploads/")) return "Invalid cover image.";
  return {
    title,
    excerpt: String(formData.get("excerpt") ?? "").trim(),
    content,
    coverImage: coverImage || null,
    tags: parseTags(String(formData.get("tags") ?? "")),
    published: formData.get("published") === "on",
  };
}

export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const input = readPost(formData);
  if (typeof input === "string") return { error: input };

  const id = String(formData.get("id") ?? "");
  if (id) await updatePost(id, input);
  else await createPost(input);

  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  await removePost(String(formData.get("id")));
  revalidatePath("/", "layout");
  redirect("/admin");
}
