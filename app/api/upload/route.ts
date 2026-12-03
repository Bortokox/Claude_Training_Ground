import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { UPLOADS_DIR, uploadPath } from "@/lib/storage";
import { IMAGE_TYPES, MAX_IMAGE_WIDTH, MAX_UPLOAD_BYTES } from "@/lib/uploads";

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }
  const ext = IMAGE_TYPES[file.type];
  if (!ext) {
    return NextResponse.json({ error: "Only JPG, PNG, GIF, WebP or AVIF images are allowed" }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Image is larger than 10 MB" }, { status: 400 });
  }

  let data: Buffer = Buffer.from(await file.arrayBuffer());
  let width: number, height: number;
  try {
    if (ext === "gif") {
      // Keep GIFs untouched so animations survive.
      ({ width, height } = await sharp(data).metadata());
    } else {
      // Rotate phone photos upright, cap the size, and drop metadata (EXIF/GPS).
      const out = await sharp(data)
        .rotate()
        .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
        .toBuffer({ resolveWithObject: true });
      data = out.data;
      ({ width, height } = out.info);
    }
  } catch {
    return NextResponse.json({ error: "That file doesn't look like a valid image" }, { status: 400 });
  }

  const name = `${randomUUID()}-${width}x${height}.${ext}`;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(uploadPath(name), data);

  return NextResponse.json({ url: `/uploads/${name}`, width, height });
}
