"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { discardPendingChanges, savePost } from "@/app/admin/actions";
import { useAutosave, type AutosaveMode, type AutosaveStatus } from "./useAutosave";
import { useUploads } from "./imageUpload";
import ImageField from "./ImageField";
import MarkdownField from "./MarkdownField";
import { SaveShortcutHint, useSaveShortcut } from "./useSaveShortcut";
import type { Post } from "@/lib/posts";

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function AutosaveIndicator({ status, mode, savedAt, error }: { status: AutosaveStatus; mode: AutosaveMode; savedAt: string | null; error: string }) {
  // `short` is shown on phones, where the bar has room for a few words only.
  let text: string, short: string;
  const loggedOut = error.startsWith("You've been logged out");
  if (status === "saving") text = short = "Saving…";
  else if (status === "error") {
    text = loggedOut ? error : `Couldn't autosave (${error}). Retrying…`;
    short = loggedOut ? "Logged out: copy your text" : "Not saved, retrying…";
  } else if (status === "dirty") text = short = "Unsaved changes…";
  else if (status === "saved" && savedAt) {
    text = mode === "pending" ? `Changes autosaved at ${timeOf(savedAt)}, not live until you click Save` : `Draft saved at ${timeOf(savedAt)}`;
    short = mode === "pending" ? `Saved privately ${timeOf(savedAt)}` : `Saved ${timeOf(savedAt)}`;
  } else {
    text = mode === "pending" ? "Autosave on: edits stay private until you click Save" : "Autosave on";
    short = "Autosave on";
  }
  return (
    <span className={`autosave-status ${status}`} role="status" aria-live="polite" title={text}>
      <span className="dot" aria-hidden="true" />
      <span className="long">{text}</span>
      <span className="short">{short}</span>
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
  // Ctrl+S saves right away without waiting for autosave. It never publishes:
  // on a published post the edits stay private until "Save changes".
  useSaveShortcut(() => autosave.save());

  // Content and cover change without an input event (photo uploads), so watch them too.
  useEffect(() => schedule(), [content, cover, schedule]);
  // If saving failed, the editor stays open: keep autosaving.
  useEffect(() => {
    if (state.error) resume();
  }, [state, resume]);
  const uploads = useUploads();
  const uploading = uploads.uploading;
  const busy = saving || uploading || discarding;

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

      <ImageField
        label="Cover photo"
        value={cover}
        onChange={setCover}
        uploads={uploads}
        emptyText="Drop a cover photo here or click to choose"
      />

      <MarkdownField
        name="content"
        value={content}
        setValue={setContent}
        uploads={uploads}
        placeholder={"## Hello\n\nWrite your post in **Markdown**…\n\nDrag & drop or paste photos right here."}
      />
      {uploads.error && <p className="error">{uploads.error}</p>}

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
        <Link href="/admin" className="btn wide-only">
          Back to posts
        </Link>
        <AutosaveIndicator status={autosave.status} mode={autosave.mode} savedAt={autosave.savedAt} error={autosave.error} />
        <SaveShortcutHint action={isPublished ? "saves your edits privately" : "saves the draft now"} />
      </div>
    </form>
  );
}
