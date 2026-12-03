"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { saveAbout } from "@/app/admin/actions";
import { useUploads } from "./imageUpload";
import ImageField from "./ImageField";
import MarkdownField from "./MarkdownField";
import { SaveShortcutHint, useSaveShortcut } from "./useSaveShortcut";
import type { AboutPage } from "@/lib/about";

export default function AboutEditor({ page }: { page: AboutPage }) {
  const [state, action, saving] = useActionState(saveAbout, {});
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  const [photo, setPhoto] = useState(page.photo ?? "");
  const uploads = useUploads();
  const formRef = useRef<HTMLFormElement>(null);
  useSaveShortcut(() => {
    if (!saving && !uploads.uploading) formRef.current?.requestSubmit();
  });

  // "Unsaved changes" = the form differs from what was last saved.
  const current = JSON.stringify({ title: title.trim(), content, photo });
  const [savedValues, setSavedValues] = useState(current);
  const submitted = useRef(current);
  useEffect(() => {
    if (state.savedAt) setSavedValues(submitted.current);
  }, [state]);
  const dirty = current !== savedValues;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <form ref={formRef} action={action} className="form editor" onSubmit={() => (submitted.current = current)}>
      <input type="hidden" name="photo" value={photo} />

      <label>
        Title
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="About BarTech" />
      </label>

      <ImageField
        label="Photo (optional)"
        value={photo}
        onChange={setPhoto}
        uploads={uploads}
        emptyText="Drop a photo of yourself or a logo here, or click to choose"
        round
      />

      <MarkdownField
        name="content"
        label="Text (Markdown)"
        value={content}
        setValue={setContent}
        uploads={uploads}
        rows={16}
        placeholder={"Who you are, what BarTech is about, how to reach you…"}
      />
      {uploads.error && <p className="error">{uploads.error}</p>}
      {state.error && <p className="error">{state.error}</p>}

      <div className="actions editor-actions">
        <button type="submit" className="btn primary" disabled={saving || uploads.uploading}>
          {saving ? "Saving…" : uploads.uploading ? "Waiting for uploads…" : <>Save<span className="wide-only">&nbsp;About page</span></>}
        </button>
        <Link href="/about" className="btn" target="_blank">
          View page
        </Link>
        <Link href="/admin" className="btn wide-only">
          Back to posts
        </Link>
        <span className={`autosave-status ${dirty ? "dirty" : state.savedAt ? "saved" : ""}`} role="status" aria-live="polite">
          <span className="dot" aria-hidden="true" />
          {dirty ? (
            "Unsaved changes"
          ) : state.savedAt ? (
            `Saved at ${new Date(state.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          ) : page.updatedAt ? (
            <>
              <span className="long">Last saved {new Date(page.updatedAt).toLocaleString()}</span>
              <span className="short">Saved {new Date(page.updatedAt).toLocaleDateString()}</span>
            </>
          ) : (
            <>
              <span className="long">Showing the default text. Save to make it yours</span>
              <span className="short">Default text</span>
            </>
          )}
        </span>
        <SaveShortcutHint action="saves" />
      </div>
    </form>
  );
}
