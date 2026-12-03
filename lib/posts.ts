import "server-only";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { POSTS_DIR, postPath } from "./storage";
import { slugify } from "./format";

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
};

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
  return { ...raw, tags: Array.isArray(raw.tags) ? raw.tags : [] };
}

function fileFor(id: string) {
  if (!ID_RE.test(id)) throw new Error("Invalid post id");
  return postPath(`${id}.json`);
}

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
  return posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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

async function uniqueSlug(title: string, excludeId?: string) {
  const base = slugify(title);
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
  };
  await write(post);
  return post;
}

export async function updatePost(id: string, input: PostInput) {
  const existing = await getPostById(id);
  if (!existing) throw new Error("Post not found");
  const slug = existing.title === input.title ? existing.slug : await uniqueSlug(input.title, id);
  const post: Post = { ...existing, ...input, slug, updatedAt: new Date().toISOString() };
  await write(post);
  return post;
}

export async function deletePost(id: string) {
  await fs.rm(fileFor(id), { force: true });
}
