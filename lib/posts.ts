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

export async function getAllPosts(): Promise<Post[]> {
  let files: string[];
  try {
    files = await fs.readdir(POSTS_DIR);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const posts = await Promise.all(
    files
      .filter((f) => f.endsWith(".json"))
      .map(async (f) => normalize(JSON.parse(await fs.readFile(postPath(f), "utf8")))),
  );
  return posts.sort(newestFirst);
}

export async function getPublishedPosts() {
  return (await getAllPosts()).filter((p) => p.published);
}

export async function getPostById(id: string): Promise<Post | null> {
  try {
    return normalize(JSON.parse(await fs.readFile(fileFor(id), "utf8")));
  } catch {
    return null;
  }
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

export async function deletePost(id: string) {
  await fs.rm(fileFor(id), { force: true });
}
