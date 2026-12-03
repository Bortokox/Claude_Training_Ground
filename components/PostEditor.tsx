"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import Markdown from "./Markdown";
import { savePost } from "@/app/admin/actions";
import { ACCEPT_IMAGES, IMAGE_TYPES } from "@/lib/uploads";
import type { Post } from "@/lib/posts";

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  return data.url;
}

const imageFiles = (files: FileList | File[] | null | undefined) =>
  Array.from(files ?? []).filter((f) => f.type in IMAGE_TYPES);

const altText = (file: File) =>
  file.name.replace(/\.[^.]+$/, "").replace(/[[\]]/g, "").replace(/^image$/, "") || "photo";

let uploadCounter = 0;

export default function PostEditor({ post }: { post?: Post }) {
  const [state, action, saving] = useActionState(savePost, {});
  const [content, setContent] = useState(post?.content ?? "");
  const [cover, setCover] = useState(post?.coverImage ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [pending, setPending] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [dragTarget, setDragTarget] = useState<"cover" | "content" | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const uploading = pending > 0;

  async function track<T>(work: Promise<T>) {
    setPending((n) => n + 1);
    try {
      return await work;
    } finally {
      setPending((n) => n - 1);
    }
  }

  async function uploadCover(files: FileList | File[] | null | undefined) {
    const [file] = imageFiles(files);
    if (!file) return;
    setUploadError("");
    try {
      setCover(await track(uploadImage(file)));
    } catch (err) {
      setUploadError((err as Error).message);
    }
  }

  /**
   * Uploads photos into the post at the cursor. A placeholder appears right away
   * and is swapped for the real image once the upload finishes.
   */
  function insertPhotos(files: FileList | File[] | null | undefined) {
    const list = imageFiles(files);
    if (list.length === 0) return;
    setUploadError("");
    setTab("write");

    const el = textareaRef.current;
    const placeholders = list.map((file) => `![Uploading ${altText(file)} #${++uploadCounter}…]()`);
    const insert = "\n" + placeholders.join("\n\n") + "\n";
    setContent((prev) => {
      const start = Math.min(el?.selectionStart ?? prev.length, prev.length);
      const end = Math.min(el?.selectionEnd ?? prev.length, prev.length);
      requestAnimationFrame(() => el?.setSelectionRange(start + insert.length, start + insert.length));
      return prev.slice(0, start) + insert + prev.slice(end);
    });

    list.forEach(async (file, i) => {
      try {
        const url = await track(uploadImage(file));
        setContent((prev) => prev.replace(placeholders[i], `![${altText(file)}](${url})`));
      } catch (err) {
        setContent((prev) => prev.replace(placeholders[i] + "\n", "").replace(placeholders[i], ""));
        setUploadError(`${file.name}: ${(err as Error).message}`);
      }
    });
  }

  function dropProps(target: "cover" | "content", onFiles: (files: FileList) => void) {
    return {
      onDragOver: (e: React.DragEvent) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragTarget(target);
      },
      onDragLeave: () => setDragTarget(null),
      onDrop: (e: React.DragEvent) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setDragTarget(null);
        onFiles(e.dataTransfer.files);
      },
    };
  }

  return (
    <form action={action} className="form editor">
      {post && <input type="hidden" name="id" value={post.id} />}
      <input type="hidden" name="coverImage" value={cover} />

      <label>
        Title
        <input name="title" defaultValue={post?.title} required placeholder="My awesome post" />
      </label>

      <label>
        Short description <small>(shown on cards and in link previews)</small>
        <input name="excerpt" defaultValue={post?.excerpt} placeholder="One or two sentences" />
      </label>

      <label>
        Tags <small>(comma separated, e.g. React, Next.js, Tutorial)</small>
        <input name="tags" defaultValue={post?.tags.join(", ")} placeholder="React, Next.js" />
      </label>

      <div className="field">
        <span>Cover photo</span>
        {cover ? (
          <div className="cover-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt="Cover preview" />
            <button type="button" className="btn" onClick={() => setCover("")}>
              Remove
            </button>
          </div>
        ) : (
          <label className={`drop-zone ${dragTarget === "cover" ? "dragging" : ""}`} {...dropProps("cover", uploadCover)}>
            <input
              type="file"
              accept={ACCEPT_IMAGES}
              disabled={uploading}
              onChange={(e) => {
                uploadCover(e.target.files);
                e.target.value = "";
              }}
            />
            <span>Drop a cover photo here or click to choose</span>
          </label>
        )}
      </div>

      <div className="field">
        <div className="editor-toolbar">
          <span>Content (Markdown)</span>
          <div className="tabs">
            <button type="button" className={tab === "write" ? "active" : ""} onClick={() => setTab("write")}>
              Write
            </button>
            <button type="button" className={tab === "preview" ? "active" : ""} onClick={() => setTab("preview")}>
              Preview
            </button>
            <button type="button" className="btn" onClick={() => inlineInputRef.current?.click()}>
              {uploading ? "Uploading…" : "📷 Insert photo"}
            </button>
            <input
              ref={inlineInputRef}
              type="file"
              hidden
              multiple
              accept={ACCEPT_IMAGES}
              onChange={(e) => {
                insertPhotos(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        <textarea
          ref={textareaRef}
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onPaste={(e) => {
            const files = imageFiles(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              insertPhotos(files);
            }
          }}
          {...dropProps("content", insertPhotos)}
          className={dragTarget === "content" ? "dragging" : ""}
          rows={20}
          placeholder={"## Hello\n\nWrite your post in **Markdown**…\n\nDrag & drop or paste photos right here."}
          hidden={tab !== "write"}
        />
        {tab === "write" && (
          <small className="hint">
            Tip: drag &amp; drop or paste photos into the text. Use ```js (or ts, python, bash…) for highlighted code.
          </small>
        )}
        {tab === "preview" && (
          <div className="preview">{content.trim() ? <Markdown>{content}</Markdown> : <em>Nothing to preview.</em>}</div>
        )}
      </div>
      {uploadError && <p className="error">{uploadError}</p>}

      <label className="checkbox">
        <input type="checkbox" name="published" defaultChecked={post?.published ?? true} />
        Published (uncheck to save as a draft)
      </label>

      {state.error && <p className="error">{state.error}</p>}

      <div className="actions">
        <button type="submit" className="btn primary" disabled={saving || uploading}>
          {saving ? "Saving…" : uploading ? "Waiting for uploads…" : post ? "Save changes" : "Publish post"}
        </button>
        <Link href="/admin" className="btn">
          Cancel
        </Link>
      </div>
    </form>
  );
}
