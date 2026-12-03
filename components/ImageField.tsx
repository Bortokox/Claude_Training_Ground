"use client";

import { useState } from "react";
import { ACCEPT_IMAGES } from "@/lib/uploads";
import { dropHandlers, imageFiles, uploadImage, type Uploads } from "./imageUpload";

/** A single photo (post cover, profile photo): drop zone when empty, preview + Remove when set. */
export default function ImageField({
  label,
  value,
  onChange,
  uploads,
  emptyText = "Drop a photo here or click to choose",
  round = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  uploads: Uploads;
  emptyText?: string;
  round?: boolean;
}) {
  const [dragging, setDragging] = useState(false);

  async function upload(files: FileList | null | undefined) {
    const [file] = imageFiles(files);
    if (!file) return;
    uploads.setError("");
    try {
      onChange(await uploads.track(uploadImage(file)));
    } catch (err) {
      uploads.setError((err as Error).message);
    }
  }

  return (
    <div className="field">
      <span>{label}</span>
      {value ? (
        <div className={`cover-preview ${round ? "round" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={`${label} preview`} />
          <button type="button" className="btn" onClick={() => onChange("")}>
            Remove
          </button>
        </div>
      ) : (
        <label className={`drop-zone ${dragging ? "dragging" : ""}`} {...dropHandlers(setDragging, upload)}>
          <input
            type="file"
            accept={ACCEPT_IMAGES}
            disabled={uploads.uploading}
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
          <span>{emptyText}</span>
        </label>
      )}
    </div>
  );
}
