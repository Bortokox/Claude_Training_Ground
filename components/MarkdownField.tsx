"use client";

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import Markdown from "./Markdown";
import { ACCEPT_IMAGES } from "@/lib/uploads";
import { altText, dropHandlers, imageFiles, uploadImage, type Uploads } from "./imageUpload";
import { applyFormat, continueList, listImages, looksLikeFileName, setImageAlt, type FormatAction, type TextEdit } from "@/lib/markdown-format";
import BlogImage from "./BlogImage";
import { useIsMac } from "./useSaveShortcut";

/** Toolbar buttons: action, label for screen readers, what's shown, shortcut key. */
const FORMAT_BUTTONS: { action: FormatAction; label: string; icon: React.ReactNode; key?: string; group?: boolean }[] = [
  { action: "bold", label: "Bold", icon: <b>B</b>, key: "B" },
  { action: "italic", label: "Italic", icon: <i>I</i>, key: "I" },
  { action: "h2", label: "Heading", icon: "H2", group: true },
  { action: "h3", label: "Sub-heading", icon: "H3" },
  { action: "link", label: "Link", icon: "🔗", key: "K", group: true },
  { action: "bullets", label: "Bulleted list", icon: "•≡" },
  { action: "numbers", label: "Numbered list", icon: "1≡" },
  { action: "quote", label: "Quote", icon: "❝" },
  { action: "code", label: "Code (select several lines for a code block)", icon: "</>" },
];
const SHORTCUT_KEYS: Record<string, FormatAction> = { b: "bold", i: "italic", k: "link" };

let uploadCounter = 0;

/**
 * Markdown text box with Write/Preview tabs and photo uploads: Insert photo
 * button, drag & drop and paste, all inserting at the cursor.
 */
export default function MarkdownField({
  name,
  label = "Content (Markdown)",
  value,
  setValue,
  uploads,
  placeholder,
  rows = 20,
}: {
  name: string;
  label?: string;
  value: string;
  setValue: Dispatch<SetStateAction<string>>;
  uploads: Uploads;
  placeholder?: string;
  rows?: number;
}) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [dragging, setDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mac = useIsMac();

  /**
   * Applies an edit through the browser's own text insertion, so Ctrl+Z
   * undoes it like typing. Falls back to setting the value directly.
   */
  function applyEdit(edit: TextEdit) {
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(edit.from, edit.to);
    const done = edit.insert
      ? document.execCommand("insertText", false, edit.insert)
      : edit.from === edit.to || document.execCommand("delete");
    if (!done) {
      setValue((prev) => prev.slice(0, edit.from) + edit.insert + prev.slice(edit.to));
      requestAnimationFrame(() => el.setSelectionRange(edit.selStart, edit.selEnd));
      return;
    }
    el.setSelectionRange(edit.selStart, edit.selEnd);
  }

  function format(action: FormatAction) {
    const el = textareaRef.current;
    if (!el) return;
    applyEdit(applyFormat(action, { text: el.value, start: el.selectionStart, end: el.selectionEnd }));
  }

  /**
   * Uploads photos at the cursor. A placeholder appears right away and is
   * swapped for the real image once the upload finishes.
   */
  function insertPhotos(files: FileList | File[] | null | undefined) {
    const list = imageFiles(files);
    if (list.length === 0) return;
    uploads.setError("");
    setTab("write");

    const el = textareaRef.current;
    const placeholders = list.map((file) => `![Uploading ${file.name.replace(/[[\]]/g, "")} #${++uploadCounter}…]()`);
    const insert = "\n" + placeholders.join("\n\n") + "\n";
    setValue((prev) => {
      const start = Math.min(el?.selectionStart ?? prev.length, prev.length);
      const end = Math.min(el?.selectionEnd ?? prev.length, prev.length);
      requestAnimationFrame(() => el?.setSelectionRange(start + insert.length, start + insert.length));
      return prev.slice(0, start) + insert + prev.slice(end);
    });

    list.forEach(async (file, i) => {
      try {
        const url = await uploads.track(uploadImage(file));
        setValue((prev) => prev.replace(placeholders[i], `![${altText(file)}](${url})`));
      } catch (err) {
        setValue((prev) => prev.replace(placeholders[i] + "\n", "").replace(placeholders[i], ""));
        uploads.setError(`${file.name}: ${(err as Error).message}`);
      }
    });
  }

  return (
    <div className="field">
      <div className="editor-toolbar">
        <span>{label}</span>
        <div className="tabs">
          <button type="button" className={tab === "write" ? "active" : ""} onClick={() => setTab("write")}>
            Write
          </button>
          <button type="button" className={tab === "preview" ? "active" : ""} onClick={() => setTab("preview")}>
            Preview
          </button>
          <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
            {uploads.uploading ? "Uploading…" : "📷 Insert photo"}
          </button>
          <input
            ref={fileInputRef}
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
      {tab === "write" && (
        <div className="format-bar" role="toolbar" aria-label="Formatting">
          {FORMAT_BUTTONS.map((b) => (
            <button
              key={b.action}
              type="button"
              className={b.group ? "group-start" : undefined}
              aria-label={b.label}
              title={b.key ? `${b.label} (${mac ? "⌘" : "Ctrl+"}${b.key})` : b.label}
              // Keep the text selected while clicking.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => format(b.action)}
            >
              {b.icon}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={textareaRef}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
            const action = SHORTCUT_KEYS[e.key.toLowerCase()];
            if (action) {
              e.preventDefault();
              format(action);
            }
          } else if (e.key === "Enter" && !e.shiftKey && !e.altKey && !e.nativeEvent.isComposing) {
            const el = e.currentTarget;
            const edit = continueList({ text: el.value, start: el.selectionStart, end: el.selectionEnd });
            if (edit) {
              e.preventDefault();
              applyEdit(edit);
            }
          }
        }}
        onPaste={(e) => {
          const files = imageFiles(e.clipboardData.files);
          if (files.length) {
            e.preventDefault();
            insertPhotos(files);
          }
        }}
        {...dropHandlers(setDragging, insertPhotos)}
        className={dragging ? "dragging" : ""}
        rows={rows}
        placeholder={placeholder}
        hidden={tab !== "write"}
      />
      {tab === "write" && <PhotoDescriptions content={value} setValue={setValue} />}
      {tab === "write" && (
        <small className="hint">
          Tip: select text and use the buttons above, or {mac ? "⌘" : "Ctrl+"}B, I and K. Drag &amp; drop or paste photos into
          the text. For highlighted code, put the language after the first ``` (e.g. ```js, ```python).
        </small>
      )}
      {tab === "preview" && (
        <div className="preview">{value.trim() ? <Markdown>{value}</Markdown> : <em>Nothing to preview.</em>}</div>
      )}
    </div>
  );
}

/**
 * Lists the photos in the text with a box for each one's description (alt
 * text): read aloud by screen readers, and shown if a photo can't load.
 */
function PhotoDescriptions({ content, setValue }: { content: string; setValue: Dispatch<SetStateAction<string>> }) {
  const images = listImages(content);
  if (images.length === 0) return null;
  const missing = images.filter((img) => looksLikeFileName(img.alt)).length;

  return (
    <details className="photo-descriptions" open={missing > 0 || undefined}>
      <summary>
        Photo descriptions{" "}
        {missing > 0 ? (
          <span className="badge draft">{missing === 1 ? "1 needs a description" : `${missing} need a description`}</span>
        ) : (
          <span className="badge published">All described</span>
        )}
      </summary>
      <p className="hint">
        Say what the photo shows, in a few words (e.g. &quot;My desk with two monitors&quot;). Screen readers read it to
        blind visitors, and it&apos;s shown if the photo can&apos;t load.
      </p>
      <ol>
        {images.map((img, i) => {
          const needs = looksLikeFileName(img.alt);
          return (
            <li key={`${i}-${img.url}`} className={needs ? "needs" : undefined}>
              <BlogImage src={img.url} alt="" sizes="56px" className="photo-thumb" />
              <input
                type="text"
                value={img.alt}
                maxLength={200}
                onChange={(e) => setValue((prev) => setImageAlt(prev, i, e.target.value))}
                placeholder="Describe this photo"
                aria-label={`Description of photo ${i + 1}`}
              />
            </li>
          );
        })}
      </ol>
    </details>
  );
}
