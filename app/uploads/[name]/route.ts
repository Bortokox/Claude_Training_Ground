import { promises as fs } from "node:fs";
import { uploadPath } from "@/lib/storage";
import { EXT_TO_TYPE, UPLOAD_NAME_RE } from "@/lib/uploads";

// Uploaded photos live outside /public so they work after `next build` too.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME_RE.test(name)) return new Response("Not found", { status: 404 });

  try {
    const data = await fs.readFile(uploadPath(name));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": EXT_TO_TYPE[name.split(".").pop()!],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
