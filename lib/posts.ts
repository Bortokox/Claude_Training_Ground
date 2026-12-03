import "server-only";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { POSTS_DIR, postPath } from "./storage";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string; // Markdown
  coverImage: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PostInput = {
  title: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  published: boolean;
};

const ID_RE = /^[a-f0-9-]{36}$/;

function fileFor(id: string) {
  if (!ID_RE.test(id)) throw new Error("Invalid post id");
  return postPath(`${id}.json`);
}

export function slugify(text: string) {
  return (
    text
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "post"
  );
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
      .map(async (f) => JSON.parse(await fs.readFile(postPath(f), "utf8")) as Post),
  );
  return posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPublishedPosts() {
  return (await getAllPosts()).filter((p) => p.published);
}

export async function getPostById(id: string): Promise<Post | null> {
  try {
    return JSON.parse(await fs.readFile(fileFor(id), "utf8")) as Post;
  } catch {
    return null;
  }
}

export async function getPostBySlug(slug: string) {
  return (await getAllPosts()).find((p) => p.slug === slug) ?? null;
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
