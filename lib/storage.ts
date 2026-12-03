import path from "node:path";

// Runtime data directory: excluded from build tracing on purpose.
export const DATA_DIR = path.resolve(
  /* turbopackIgnore: true */ process.env.DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), "data"),
);
export const POSTS_DIR = path.join(/* turbopackIgnore: true */ DATA_DIR, "posts");
export const UPLOADS_DIR = path.join(/* turbopackIgnore: true */ DATA_DIR, "uploads");

export const uploadPath = (name: string) => path.join(/* turbopackIgnore: true */ UPLOADS_DIR, name);
export const postPath = (file: string) => path.join(/* turbopackIgnore: true */ POSTS_DIR, file);
export const PAGES_DIR = path.join(/* turbopackIgnore: true */ DATA_DIR, "pages");
export const pagePath = (file: string) => path.join(/* turbopackIgnore: true */ PAGES_DIR, file);
export const TRASH_DIR = path.join(/* turbopackIgnore: true */ DATA_DIR, "trash");
export const trashPath = (file: string) => path.join(/* turbopackIgnore: true */ TRASH_DIR, file);
