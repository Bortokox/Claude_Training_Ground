import "server-only";
import { promises as fs } from "node:fs";
import { TRASH_DIR, pagePath, trashPath, uploadPath } from "./storage";
import { UPLOAD_NAME_RE } from "./uploads";
import { deletePost, getAllPosts, getPostById, restorePost, type Post } from "./posts";

/**
 * Recycle bin. Deleting a post in the admin panel moves its file to
 * data/trash. It can be restored for TRASH_DAYS days; after that (or when
 * deleted forever) it's removed, together with photos nothing else uses.
 */
export const TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const ID_RE = /^[a-f0-9-]{36}$/;

export type TrashedPost = { post: Post; deletedAt: string; expiresAt: string };

const fileFor = (id: string) => trashPath(`${id}.json`);

async function writeAtomic(file: string, data: unknown) {
  await fs.mkdir(TRASH_DIR, { recursive: true });
  await fs.writeFile(`${file}.tmp`, JSON.stringify(data, null, 2));
  await fs.rename(`${file}.tmp`, file);
}

export async function moveToTrash(id: string) {
  const post = await getPostById(id);
  if (!post) return null;
  // Write the copy first, so a crash in between can't lose the post.
  await writeAtomic(fileFor(id), { post, deletedAt: new Date().toISOString() });
  await deletePost(id);
  return post;
}

async function readTrashed(file: string): Promise<TrashedPost | null> {
  try {
    const { post, deletedAt } = JSON.parse(await fs.readFile(trashPath(file), "utf8"));
    if (!post?.id || typeof deletedAt !== "string") return null;
    return { post, deletedAt, expiresAt: new Date(Date.parse(deletedAt) + TRASH_DAYS * DAY_MS).toISOString() };
  } catch {
    return null;
  }
}

/** Everything in the bin, most recently deleted first. */
export async function getTrash(): Promise<TrashedPost[]> {
  let files: string[];
  try {
    files = (await fs.readdir(TRASH_DIR)).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const items = (await Promise.all(files.map(readTrashed))).filter((x): x is TrashedPost => x !== null);
  return items.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

export async function restoreFromTrash(id: string) {
  if (!ID_RE.test(id)) return null;
  const item = await readTrashed(`${id}.json`);
  if (!item) return null;
  const post = await restorePost(item.post);
  await fs.rm(fileFor(id), { force: true });
  return post;
}

/** Photo file names a piece of content refers to (/uploads/<name>). */
function photosIn(text: string) {
  return new Set([...text.matchAll(/\/uploads\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]).filter((n) => UPLOAD_NAME_RE.test(n)));
}

/** Deletes those of `candidates` that no post, binned post or the About page still uses. */
async function removeUnusedPhotos(candidates: Set<string>) {
  if (candidates.size === 0) return;
  const inUse = new Set<string>();
  const add = (text: string) => photosIn(text).forEach((n) => inUse.add(n));
  for (const post of await getAllPosts()) add(JSON.stringify(post));
  for (const item of await getTrash()) add(JSON.stringify(item.post));
  add(await fs.readFile(pagePath("about.json"), "utf8").catch(() => ""));
  await Promise.all([...candidates].filter((n) => !inUse.has(n)).map((n) => fs.rm(uploadPath(n), { force: true })));
}

export async function deleteForever(id: string) {
  if (!ID_RE.test(id)) return;
  const item = await readTrashed(`${id}.json`);
  await fs.rm(fileFor(id), { force: true });
  if (item) await removeUnusedPhotos(photosIn(JSON.stringify(item.post)));
}

export async function emptyTrash() {
  for (const item of await getTrash()) await deleteForever(item.post.id);
}

/** Removes posts that have been in the bin longer than TRASH_DAYS. Cheap when there's nothing to do. */
export async function purgeExpiredTrash(now = Date.now()) {
  for (const item of await getTrash()) {
    if (Date.parse(item.expiresAt) <= now) await deleteForever(item.post.id);
  }
}
