import "server-only";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { POSTS_DIR, postPath } from "./storage";
import { plainText, slugify } from "./format";
import { parseQuery, score } from "./search";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string; // Markdown
  coverImage: string | null;
  tags: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
  /**
   * When the post was first published (null if never). Once set, the post's
   * address (slug) is locked so shared links keep working, even if the title
   * changes or the post is unpublished and published again.
   */
  publishedAt: string | null;
  /**
   * Autosaved edits to a published post that aren't live yet. Readers keep
   * seeing the fields above until the admin clicks Save (or discards these).
   */
  pendingChanges: PendingChanges | null;
};

/** The parts of a post the editor autosaves (everything except publish state). */
export type PostContent = Pick<Post, "title" | "excerpt" | "content" | "coverImage" | "tags">;
export type PendingChanges = PostContent & { savedAt: string };

export type PostInput = {
  title: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  tags: string[];
  published: boolean;
};

const ID_RE = /^[a-f0-9-]{36}$/;

// Fill in fields added after a post was first saved.
function normalize(raw: Post): Post {
  return {
    ...raw,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    pendingChanges: raw.pendingChanges ?? null,
    // Posts saved before publishedAt existed: if they're live, links may be out there.
    publishedAt: raw.publishedAt ?? (raw.published ? raw.createdAt : null),
  };
}

function fileFor(id: string) {
  if (!ID_RE.test(id)) throw new Error("Invalid post id");
  return postPath(`${id}.json`);
}

/**
 * The date shown to readers and used for ordering: when the post was first
 * published, or when it was started if it has never been published.
 */
export function postDate(post: Post) {
  return post.publishedAt ?? post.createdAt;
}

const newestFirst = (a: Post, b: Post) => postDate(b).localeCompare(postDate(a));

// ---------------------------------------------------------------------------
// Loading posts
//
// Posts are kept in memory. Each call only checks the files' size and
// modification time and re-reads the ones that changed, so pages don't
// re-parse every post on every visit, yet edits made by hand are still
// picked up. A file that can't be read is skipped (and reported in the admin
// panel) instead of taking the whole site down.
// ---------------------------------------------------------------------------

type CacheEntry = { mtimeMs: number; size: number; post: Post | null; error?: string };
const fileCache = new Map<string, CacheEntry>();

export type BrokenPostFile = { file: string; error: string };

function parsePost(text: string): Post {
  const raw = JSON.parse(text);
  const ok =
    raw && typeof raw === "object" &&
    typeof raw.id === "string" && typeof raw.slug === "string" &&
    typeof raw.title === "string" && typeof raw.content === "string" &&
    typeof raw.createdAt === "string";
  if (!ok) throw new Error("missing id, slug, title, content or createdAt");
  return normalize(raw);
}

async function loadAll(): Promise<{ posts: Post[]; broken: BrokenPostFile[] }> {
  let files: string[];
  try {
    files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith(".json"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    fileCache.clear();
    return { posts: [], broken: [] };
  }

  const present = new Set(files);
  for (const file of fileCache.keys()) if (!present.has(file)) fileCache.delete(file);

  await Promise.all(
    files.map(async (file) => {
      const path = postPath(file);
      let stat;
      try {
        stat = await fs.stat(path);
      } catch {
        fileCache.delete(file); // removed in the meantime
        return;
      }
      const cached = fileCache.get(file);
      if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return;
      try {
        const post = parsePost(await fs.readFile(path, "utf8"));
        fileCache.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, post });
      } catch (err) {
        const error = (err as Error).message;
        console.error(`[posts] Skipping unreadable post file ${file}: ${error}`);
        fileCache.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, post: null, error });
      }
    }),
  );

  const posts: Post[] = [];
  const broken: BrokenPostFile[] = [];
  for (const [file, entry] of fileCache) {
    if (entry.post) posts.push(entry.post);
    else broken.push({ file, error: entry.error ?? "unreadable" });
  }
  return { posts: posts.sort(newestFirst), broken };
}

export async function getAllPosts(): Promise<Post[]> {
  return (await loadAll()).posts;
}

/** Post files that couldn't be read, shown as a warning in the admin panel. */
export async function getBrokenPostFiles() {
  return (await loadAll()).broken;
}

export async function getPublishedPosts() {
  return (await getAllPosts()).filter((p) => p.published);
}

export async function getPostById(id: string): Promise<Post | null> {
  if (!ID_RE.test(id)) return null;
  return (await getAllPosts()).find((p) => p.id === id) ?? null;
}

export async function getPostBySlug(slug: string) {
  return (await getAllPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getPostsByTag(tagSlug: string) {
  return (await getPublishedPosts()).filter((p) => p.tags.some((t) => slugify(t) === tagSlug));
}

/** Tags used by published posts, with how many posts use each. */
export async function getAllTags() {
  const tags = new Map<string, { name: string; slug: string; count: number }>();
  for (const post of await getPublishedPosts()) {
    for (const name of post.tags) {
      const slug = slugify(name);
      const entry = tags.get(slug) ?? { name, slug, count: 0 };
      entry.count++;
      tags.set(slug, entry);
    }
  }
  return [...tags.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Published posts matching a search query, best match first. */
export async function searchPosts(query: string) {
  const terms = parseQuery(query);
  if (terms.length === 0) return { terms, results: [] };
  const results = (await getPublishedPosts())
    .map((post) => {
      const text = plainText(post.content);
      return { post, text, score: score({ ...post, text }, terms) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || newestFirst(a.post, b.post));
  return { terms, results };
}

/**
 * Up to `limit` other published posts that share tags with `post`, most shared
 * tags first, then newest. If none share a tag, the latest posts instead
 * (byTags = false), so readers always have somewhere to go next.
 */
export async function getRelatedPosts(post: Post, limit = 3) {
  const mine = new Set(post.tags.map(slugify));
  const others = (await getPublishedPosts()).filter((p) => p.id !== post.id);
  const related = others
    .map((p) => ({ post: p, shared: p.tags.filter((t) => mine.has(slugify(t))).length }))
    .filter((r) => r.shared > 0)
    .sort((a, b) => b.shared - a.shared || newestFirst(a.post, b.post))
    .map((r) => r.post);
  return related.length > 0
    ? { posts: related.slice(0, limit), byTags: true }
    : { posts: others.slice(0, limit), byTags: false };
}

/**
 * The slug a post should have after a save: fixed once the post has ever been
 * published, otherwise following the (possibly new) title.
 */
async function slugFor(existing: Post, newTitle: string) {
  if (existing.publishedAt || existing.title === newTitle) return existing.slug;
  return uniqueSlug(newTitle, existing.id);
}

async function uniqueSlug(title: string, excludeId?: string) {
  const base = slugify(title || "untitled");
  const taken = new Set((await getAllPosts()).filter((p) => p.id !== excludeId).map((p) => p.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

async function write(post: Post) {
  await fs.mkdir(POSTS_DIR, { recursive: true });
  const file = fileFor(post.id);
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(post, null, 2));
  await fs.rename(tmp, file); // atomic replace
  // Update the cache right away, so a read straight after a save never sees
  // the old version (even if the file's timestamp didn't visibly change).
  const stat = await fs.stat(file);
  fileCache.set(`${post.id}.json`, { mtimeMs: stat.mtimeMs, size: stat.size, post });
}

export async function createPost(input: PostInput) {
  const now = new Date().toISOString();
  const post: Post = {
    id: randomUUID(),
    slug: await uniqueSlug(input.title),
    ...input,
    createdAt: now,
    updatedAt: now,
    publishedAt: input.published ? now : null,
    pendingChanges: null,
  };
  await write(post);
  return post;
}

export async function updatePost(id: string, input: PostInput) {
  const existing = await getPostById(id);
  if (!existing) throw new Error("Post not found");
  const now = new Date().toISOString();
  // Saving applies everything, so any autosaved pending changes are now live.
  const post: Post = {
    ...existing,
    ...input,
    slug: await slugFor(existing, input.title),
    updatedAt: now,
    publishedAt: existing.publishedAt ?? (input.published ? now : null),
    pendingChanges: null,
  };
  await write(post);
  return post;
}

const sameContent = (a: PostContent, b: PostContent) =>
  a.title === b.title &&
  a.excerpt === b.excerpt &&
  a.content === b.content &&
  a.coverImage === b.coverImage &&
  a.tags.join("\u0000") === b.tags.join("\u0000");

/**
 * Autosave from the editor.
 * - No id: creates a new draft (title may still be empty).
 * - Draft: saves straight into the post.
 * - Published post: stores the edits as pendingChanges; the live post is untouched.
 */
export async function autosavePost(id: string | null, content: PostContent) {
  const now = new Date().toISOString();
  if (!id) {
    const post = await createPost({ ...content, published: false });
    return { post, mode: "draft" as const, savedAt: now };
  }

  const existing = await getPostById(id);
  if (!existing) throw new Error("Post not found");

  if (existing.published) {
    const pendingChanges = sameContent(existing, content) ? null : { ...content, savedAt: now };
    const post = { ...existing, pendingChanges };
    await write(post);
    return { post, mode: "pending" as const, savedAt: now };
  }

  const slug = await slugFor(existing, content.title);
  const post: Post = { ...existing, ...content, slug, updatedAt: now, pendingChanges: null };
  await write(post);
  return { post, mode: "draft" as const, savedAt: now };
}

export async function discardPendingChanges(id: string) {
  const existing = await getPostById(id);
  if (existing?.pendingChanges) await write({ ...existing, pendingChanges: null });
}

/** Removes the post's file. Use moveToTrash (lib/trash.ts) to delete from the admin panel. */
export async function deletePost(id: string) {
  await fs.rm(fileFor(id), { force: true });
  fileCache.delete(`${id}.json`);
}

/**
 * Puts a post back, e.g. from the recycle bin. Its address is kept unless
 * another post has taken it in the meantime.
 */
export async function restorePost(post: Post) {
  const taken = (await getAllPosts()).some((p) => p.slug === post.slug && p.id !== post.id);
  const restored = normalize(taken ? { ...post, slug: await uniqueSlug(post.title || "untitled", post.id) } : post);
  await write(restored);
  return restored;
}
