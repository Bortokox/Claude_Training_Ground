"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Markdown from "./Markdown";
import { discardPendingChanges, savePost } from "@/app/admin/actions";
import { useAutosave, type AutosaveMode, type AutosaveStatus } from "./useAutosave";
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

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function AutosaveIndicator({ status, mode, savedAt, error }: { status: AutosaveStatus; mode: AutosaveMode; savedAt: string | null; error: string }) {
  let text: string;
  if (status === "saving") text = "Saving…";
  else if (status === "error") text = error.startsWith("You've been logged out") ? error : `Couldn't autosave (${error}). Retrying…`;
  else if (status === "dirty") text = "Unsaved changes…";
  else if (status === "saved" && savedAt)
    text = mode === "pending" ? `Changes autosaved at ${timeOf(savedAt)}, not live until you click Save` : `Draft saved at ${timeOf(savedAt)}`;
  else text = mode === "pending" ? "Autosave on: edits stay private until you click Save" : "Autosave on";
  return (
    <span className={`autosave-status ${status}`} role="status" aria-live="polite">
      <span className="dot" aria-hidden="true" />
      {text}
    </span>
  );
}

export default function PostEditor({ post }: { post?: Post }) {
  const [state, action, saving] = useActionState(savePost, {});
  // A published post with autosaved edits opens with those edits.
  const pendingEdits = post?.published ? post.pendingChanges : null;
  const initial = pendingEdits ?? post;
  const [content, setContent] = useState(initial?.content ?? "");
  const [cover, setCover] = useState(initial?.coverImage ?? "");
  const formRef = useRef<HTMLFormElement>(null);
  const autosave = useAutosave({
    formRef,
    initialId: post?.id ?? "",
    initialMode: post?.published ? "pending" : "draft",
    initialSlug: post?.slug ?? "",
  });
  // Once a post has been published its address is fixed (see lib/posts.ts).
  const addressLocked = Boolean(post?.publishedAt);
  const [discarding, startDiscard] = useTransition();
  const isPublished = post?.published ?? false;
  const { schedule, resume } = autosave;

  // Content and cover change without an input event (photo uploads), so watch them too.
  useEffect(() => schedule(), [content, cover, schedule]);
  // If saving failed, the editor stays open: keep autosaving.
  useEffect(() => {
    if (state.error) resume();
  }, [state, resume]);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [pending, setPending] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [dragTarget, setDragTarget] = useState<"cover" | "content" | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const uploading = pending > 0;
  const busy = saving || uploading || discarding;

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
    <form
      ref={formRef}
      action={action}
      className="form editor"
      onInput={schedule}
      onSubmit={(e) => {
        if (!e.defaultPrevented && e.currentTarget.checkValidity()) autosave.stop(); // Save takes over from here
      }}
    >
      <input type="hidden" name="id" value={autosave.postId} />
      <input type="hidden" name="coverImage" value={cover} />

      {pendingEdits && (
        <div className="notice">
          <p>
            You&apos;re seeing edits autosaved on {new Date(pendingEdits.savedAt).toLocaleString()} that aren&apos;t live yet.
            Readers still see the published version until you click <strong>Save changes</strong>.
          </p>
          <button
            type="button"
            className="btn"
            disabled={discarding}
            onClick={() => {
              if (!confirm("Discard the autosaved edits and go back to the published version?")) return;
              autosave.stop();
              startDiscard(async () => {
                await discardPendingChanges(post!.id);
                window.location.reload();
              });
            }}
          >
            {discarding ? "Discarding…" : "Discard edits"}
          </button>
        </div>
      )}

      <label>
        Title
        <input name="title" defaultValue={initial?.title} required placeholder="My awesome post" />
        <small className="post-address">
          {autosave.slug ? (
            <>
              Address:{" "}
              {addressLocked ? (
                <a href={`/posts/${autosave.slug}`} target="_blank" rel="noreferrer">
                  /posts/{autosave.slug}
                </a>
              ) : (
                <code>/posts/{autosave.slug}</code>
              )}{" "}
              {addressLocked
                ? "· fixed, because this post has been published (changing the title won't break links)"
                : "· follows the title until you publish, then stays fixed"}
            </>
          ) : (
            "Address: made from the title when the draft is first saved, then fixed once published"
          )}
        </small>
      </label>

      <label>
        Short description <small>(shown on cards and in link previews)</small>
        <input name="excerpt" defaultValue={initial?.excerpt} placeholder="One or two sentences" />
      </label>

      <label>
        Tags <small>(comma separated, e.g. React, Next.js, Tutorial)</small>
        <input name="tags" defaultValue={initial?.tags.join(", ")} placeholder="React, Next.js" />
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

      {state.error && <p className="error">{state.error}</p>}

      {/* The clicked button's name/value ("intent") tells the server what to do. */}
      <div className="actions editor-actions">
        <button type="submit" name="intent" value="publish" className="btn primary" disabled={busy}>
          {saving ? "Saving…" : uploading ? "Waiting for uploads…" : isPublished ? "Save changes" : "Publish"}
        </button>
        <button
          type="submit"
          name="intent"
          value="draft"
          className="btn"
          disabled={busy}
          onClick={(e) => {
            if (isPublished && !confirm("Unpublish this post? It will be hidden from readers and kept as a draft.")) {
              e.preventDefault();
            }
          }}
        >
          {isPublished ? "Unpublish" : "Save draft"}
        </button>
        <Link href="/admin" className="btn">
          Back to posts
        </Link>
        <AutosaveIndicator status={autosave.status} mode={autosave.mode} savedAt={autosave.savedAt} error={autosave.error} />
      </div>
    </form>
  );
}
