"use client";

import { useState } from "react";
import { IMAGE_TYPES } from "@/lib/uploads";
import { looksLikeFileName } from "@/lib/markdown-format";

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  return data.url;
}

export const imageFiles = (files: FileList | File[] | null | undefined) =>
  Array.from(files ?? []).filter((f) => f.type in IMAGE_TYPES);

/**
 * Starting description for an uploaded photo: its file name if that's
 * meaningful ("my-desk.jpg" -> "my desk"), otherwise empty, so the editor asks
 * for one instead of telling screen-reader users "IMG_2034".
 */
export function altText(file: File) {
  const name = file.name.replace(/\.[^.]+$/, "").replace(/[[\]]/g, "").trim();
  if (looksLikeFileName(name)) return "";
  return /\s/.test(name) ? name : name.replace(/[-_]+/g, " ");
}

/** Shared upload state for an editor: how many uploads are running, and the last error. */
export function useUploads() {
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");

  async function track<T>(work: Promise<T>) {
    setPending((n) => n + 1);
    try {
      return await work;
    } finally {
      setPending((n) => n - 1);
    }
  }

  return { uploading: pending > 0, error, setError, track };
}

export type Uploads = ReturnType<typeof useUploads>;

/** Drag-and-drop handlers that highlight the target while files hover over it. */
export function dropHandlers(setDragging: (on: boolean) => void, onFiles: (files: FileList) => void) {
  return {
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      setDragging(false);
      onFiles(e.dataTransfer.files);
    },
  };
}
