"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const DEBOUNCE_MS = 1500; // save this long after you stop typing
const MAX_WAIT_MS = 15000; // ...and at least this often while you keep typing
const MAX_RETRY_MS = 30000;

export type AutosaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";
export type AutosaveMode = "draft" | "pending";

type Payload = { id: string; title: string; excerpt: string; tags: string; content: string; coverImage: string };

// Placeholders for photos still uploading shouldn't end up in a saved post.
const UPLOADING_RE = /!\[Uploading [^\]]*…\]\(\)\n?/g;

function readForm(form: HTMLFormElement, id: string): Payload {
  const data = new FormData(form);
  const get = (key: string) => String(data.get(key) ?? "");
  return {
    id,
    title: get("title"),
    excerpt: get("excerpt"),
    tags: get("tags"),
    content: get("content").replace(UPLOADING_RE, ""),
    coverImage: get("coverImage"),
  };
}

// Compares what matters, so switching posts or ids doesn't count as a change.
const keyOf = ({ id: _id, ...fields }: Payload) => JSON.stringify(fields);
const isEmpty = (p: Payload) => !p.title.trim() && !p.excerpt.trim() && !p.tags.trim() && !p.content.trim() && !p.coverImage;

/**
 * Saves the editor form to /api/autosave a moment after each change.
 * Requests run one at a time (a new post must get its id before the next
 * save), failures retry with backoff, and a final save is sent with
 * sendBeacon if the page is closed or left with unsaved changes.
 */
export function useAutosave({
  formRef,
  initialId,
  initialMode,
  initialSlug,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  initialId: string;
  initialMode: AutosaveMode;
  initialSlug: string;
}) {
  const [postId, setPostId] = useState(initialId);
  const [slug, setSlug] = useState(initialSlug);
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [mode, setMode] = useState<AutosaveMode>(initialMode);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState("");

  const idRef = useRef(initialId);
  const lastSavedKey = useRef<string | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const retryTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const firstChangeAt = useRef<number | null>(null);
  const inFlight = useRef(false);
  const queued = useRef(false);
  const retryDelay = useRef(2000);
  const stopped = useRef(false);

  // Last form contents seen. When the editor is closed, React detaches the
  // form before cleanup runs, so the final save has to use this copy.
  const latest = useRef<Payload | null>(null);

  const snapshot = useCallback(() => {
    if (formRef.current) latest.current = readForm(formRef.current, idRef.current);
    else if (latest.current) latest.current = { ...latest.current, id: idRef.current };
    return latest.current;
  }, [formRef]);

  const isDirty = useCallback(() => {
    const snap = snapshot();
    if (!snap || lastSavedKey.current === null) return false;
    if (!idRef.current && isEmpty(snap)) return false;
    return keyOf(snap) !== lastSavedKey.current;
  }, [snapshot]);

  // What's in the form when the editor opens counts as saved.
  useEffect(() => {
    const snap = snapshot();
    if (snap) lastSavedKey.current = keyOf(snap);
  }, [snapshot]);

  const save = useCallback(async () => {
    clearTimeout(debounceTimer.current);
    clearTimeout(retryTimer.current);
    if (stopped.current) return;
    if (inFlight.current) {
      queued.current = true;
      return;
    }
    const snap = snapshot();
    if (!snap) return;
    const key = keyOf(snap);
    if (key === lastSavedKey.current || (!snap.id && isEmpty(snap))) {
      setStatus((s) => (s === "dirty" ? (savedAt ? "saved" : "idle") : s));
      return;
    }

    inFlight.current = true;
    firstChangeAt.current = null;
    setStatus("saving");
    try {
      const res = await fetch("/api/autosave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snap),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        stopped.current = true;
        throw new Error("You've been logged out. Copy your text somewhere safe, then log in again.");
      }
      if (!res.ok) throw new Error(data.error ?? `Server error (${res.status})`);

      lastSavedKey.current = key;
      if (!idRef.current) {
        // The new post now exists as a draft: keep editing it from here on.
        idRef.current = data.id;
        setPostId(data.id);
        window.history.replaceState(null, "", `/admin/edit/${data.id}`);
      }
      setMode(data.mode);
      if (data.slug) setSlug(data.slug);
      setSavedAt(data.savedAt);
      setError("");
      setStatus("saved");
      retryDelay.current = 2000;
    } catch (err) {
      setError((err as Error).message);
      setStatus("error");
      if (!stopped.current) {
        retryTimer.current = setTimeout(save, retryDelay.current);
        retryDelay.current = Math.min(retryDelay.current * 2, MAX_RETRY_MS);
      }
    } finally {
      inFlight.current = false;
      if (queued.current) {
        queued.current = false;
        save();
      }
    }
  }, [snapshot, savedAt]);

  /** Call after any change to the form. */
  const schedule = useCallback(() => {
    if (stopped.current) return;
    if (!isDirty()) return;
    setStatus((s) => (s === "saving" ? s : "dirty"));
    const now = Date.now();
    firstChangeAt.current ??= now;
    clearTimeout(debounceTimer.current);
    if (now - firstChangeAt.current >= MAX_WAIT_MS) save();
    else debounceTimer.current = setTimeout(save, DEBOUNCE_MS);
  }, [isDirty, save]);

  /** Stop autosaving, e.g. while the form is being submitted or changes are discarded. */
  const stop = useCallback(() => {
    stopped.current = true;
    clearTimeout(debounceTimer.current);
    clearTimeout(retryTimer.current);
  }, []);

  // Last-chance save when the tab is closed or the editor is left.
  useEffect(() => {
    const flushWithBeacon = () => {
      const snap = snapshot();
      if (stopped.current || !snap || !isDirty()) return false;
      const blob = new Blob([JSON.stringify(snap)], { type: "application/json" });
      return navigator.sendBeacon("/api/autosave", blob);
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (stopped.current) return;
      const unsaved = isDirty() || inFlight.current;
      flushWithBeacon();
      if (unsaved) e.preventDefault(); // browser asks "Leave site?"
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      flushWithBeacon(); // in-app navigation away from the editor
      clearTimeout(debounceTimer.current);
      clearTimeout(retryTimer.current);
    };
  }, [snapshot, isDirty]);

  /** Undo stop(), e.g. when submitting failed and the editor stays open. */
  const resume = useCallback(() => {
    stopped.current = false;
  }, []);

  return { postId, slug, status, mode, savedAt, error, schedule, save, stop, resume };
}
