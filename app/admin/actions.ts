"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { normalizeNewlines, parseTags } from "@/lib/format";
import { saveAboutPage } from "@/lib/about";
import { saveSettings } from "@/lib/settings";
import { isLang } from "@/lib/i18n";
import { clientKey, loginBlockedFor, recordLoginFailure, recordLoginSuccess } from "@/lib/rate-limit";
import { deleteForever, emptyTrash as emptyBin, moveToTrash, restoreFromTrash } from "@/lib/trash";
import {
  createPost,
  discardPendingChanges as discardPending,
  updatePost,
  type PostInput,
} from "@/lib/posts";

export type FormState = { error?: string };

const tooMany = (ms: number) => {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
};

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = clientKey(await headers());
  const blocked = loginBlockedFor(client);
  if (blocked) return tooMany(blocked);

  if (!checkPassword(String(formData.get("password") ?? ""))) {
    const lockedFor = recordLoginFailure(client);
    await new Promise((r) => setTimeout(r, 750)); // slows down guessing
    return lockedFor ? tooMany(lockedFor) : { error: "Wrong password." };
  }
  recordLoginSuccess(client);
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

/** Moves a post to the recycle bin; the posts list then offers Undo. */
export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  await moveToTrash(id);
  revalidatePath("/", "layout");
  redirect(`/admin?deleted=${encodeURIComponent(id)}`);
}

export async function restorePost(formData: FormData) {
  await requireAdmin();
  const post = await restoreFromTrash(String(formData.get("id")));
  revalidatePath("/", "layout");
  // Undo on the posts list returns there; Restore in the bin stays in the bin.
  const back = formData.get("from") === "trash" ? "/admin/trash" : "/admin";
  redirect(post ? `${back}?restored=${encodeURIComponent(post.id)}` : back);
}

export async function deletePostForever(formData: FormData) {
  await requireAdmin();
  await deleteForever(String(formData.get("id")));
  redirect("/admin/trash");
}

export async function emptyTrash() {
  await requireAdmin();
  await emptyBin();
  redirect("/admin/trash");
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

export type SettingsFormState = { error?: string; savedAt?: string };

export async function saveSiteSettings(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await requireAdmin();
  const siteName = String(formData.get("siteName") ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  const tagline = String(formData.get("tagline") ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  const language = formData.get("language");
  if (!siteName) return { error: "The blog needs a name." };
  if (!isLang(language)) return { error: "Choose a language." };
  await saveSettings({ siteName, tagline, language });
  revalidatePath("/", "layout"); // the name and language appear on every page
  return { savedAt: new Date().toISOString() };
}
