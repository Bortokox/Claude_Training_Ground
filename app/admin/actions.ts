"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { normalizeNewlines, parseTags } from "@/lib/format";
import { saveAboutPage } from "@/lib/about";
import {
  createPost,
  deletePost as removePost,
  discardPendingChanges as discardPending,
  updatePost,
  type PostInput,
} from "@/lib/posts";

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
  const content = normalizeNewlines(String(formData.get("content") ?? ""));
  const coverImage = String(formData.get("coverImage") ?? "").trim();
  if (!title) return "Title is required.";
  if (coverImage && !coverImage.startsWith("/uploads/")) return "Invalid cover image.";
  return {
    title,
    excerpt: String(formData.get("excerpt") ?? "").trim(),
    content,
    coverImage: coverImage || null,
    tags: parseTags(String(formData.get("tags") ?? "")),
    // Set by the button that was clicked: "Publish"/"Save changes" or "Save draft"/"Unpublish".
    published: formData.get("intent") === "publish",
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

/** Throws away autosaved edits of a published post; the live version stays. */
export async function discardPendingChanges(id: string) {
  await requireAdmin();
  await discardPending(id);
  revalidatePath("/admin", "layout");
}

export type AboutFormState = { error?: string; savedAt?: string };

export async function saveAbout(_prev: AboutFormState, formData: FormData): Promise<AboutFormState> {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  const photo = String(formData.get("photo") ?? "").trim();
  if (!title) return { error: "Title is required." };
  if (photo && !photo.startsWith("/uploads/")) return { error: "Invalid photo." };
  const saved = await saveAboutPage({ title, photo: photo || null, content: normalizeNewlines(String(formData.get("content") ?? "")) });
  revalidatePath("/about");
  return { savedAt: saved.updatedAt! };
}
