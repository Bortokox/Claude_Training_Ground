export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
};
export const EXT_TO_TYPE: Record<string, string> = Object.fromEntries(
  Object.entries(IMAGE_TYPES).map(([type, ext]) => [ext, type]),
);
export const ACCEPT_IMAGES = Object.keys(IMAGE_TYPES).join(",");
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGE_WIDTH = 2400;

// "<uuid>-<width>x<height>.<ext>" (older uploads have no size part)
export const UPLOAD_NAME_RE = /^[a-f0-9-]{36}(?:-(\d{1,5})x(\d{1,5}))?\.(jpg|png|gif|webp|avif)$/;

/** Width/height of an uploaded image, read from its file name. */
export function uploadedImageSize(src: string): { width: number; height: number } | null {
  if (!src.startsWith("/uploads/")) return null;
  const m = UPLOAD_NAME_RE.exec(src.slice("/uploads/".length));
  return m?.[1] ? { width: Number(m[1]), height: Number(m[2]) } : null;
}
