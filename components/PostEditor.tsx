"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import Markdown from "./Markdown";
import { savePost } from "@/app/admin/actions";
import type { Post } from "@/lib/posts";

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  return data.url;
}

export default function PostEditor({ post }: { post?: Post }) {
  const [state, action, saving] = useActionState(savePost, {});
  const [content, setContent] = useState(post?.content ?? "");
  const [cover, setCover] = useState(post?.coverImage ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  async function handleUpload(file: File | undefined, onDone: (url: string, file: File) => void) {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      onDone(await uploadImage(file), file);
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function insertAtCursor(text: string) {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? content.length;
    const end = el?.selectionEnd ?? content.length;
    const next = content.slice(0, start) + text + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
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
        Short description <small>(shown on the home page)</small>
        <input name="excerpt" defaultValue={post?.excerpt} placeholder="One or two sentences" />
      </label>

      <div className="field">
        <span>Cover photo</span>
        {cover ? (
          <div className="cover-preview">
            <img src={cover} alt="Cover preview" />
            <button type="button" className="btn" onClick={() => setCover("")}>
              Remove
            </button>
          </div>
        ) : (
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
            disabled={uploading}
            onChange={(e) => handleUpload(e.target.files?.[0], (url) => setCover(url))}
          />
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
            <button
              type="button"
              className="btn"
              disabled={uploading}
              onClick={() => inlineInputRef.current?.click()}
            >
              {uploading ? "Uploading…" : "📷 Insert photo"}
            </button>
            <input
              ref={inlineInputRef}
              type="file"
              hidden
              accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
              onChange={(e) => {
                handleUpload(e.target.files?.[0], (url, file) => {
                  const alt = file.name.replace(/\.[^.]+$/, "").replace(/[[\]]/g, "");
                  insertAtCursor(`\n![${alt}](${url})\n`);
                });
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
          rows={20}
          placeholder={"## Hello\n\nWrite your post in **Markdown**…"}
          hidden={tab !== "write"}
        />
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
          {saving ? "Saving…" : post ? "Save changes" : "Publish post"}
        </button>
        <Link href="/admin" className="btn">
          Cancel
        </Link>
      </div>
    </form>
  );
}
