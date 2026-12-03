"use client";

import { useEffect, useRef, useState } from "react";

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** True on Apple devices, where shortcuts use ⌘ instead of Ctrl. False until mounted. */
export function useIsMac() {
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(isMac()), []);
  return mac;
}

/** Runs `onSave` on Ctrl+S (Cmd+S on a Mac) instead of the browser's "Save page as". */
export function useSaveShortcut(onSave: () => void) {
  const latest = useRef(onSave);
  useEffect(() => {
    latest.current = onSave;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        latest.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** "Ctrl+S" / "⌘S" hint shown next to the save buttons. */
export function SaveShortcutHint({ action }: { action: string }) {
  const mac = useIsMac();
  return (
    <small className="shortcut-hint">
      <kbd>{mac ? "⌘S" : "Ctrl+S"}</kbd> {action}
    </small>
  );
}
