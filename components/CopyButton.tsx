"use client";

import { useRef, useState } from "react";
import { useT } from "./I18nProvider";

/** Copies the text of the <pre> it sits next to. */
export default function CopyButton() {
  const t = useT();
  const ref = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    const code = ref.current?.parentElement?.querySelector("pre")?.innerText ?? "";
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button ref={ref} type="button" className="copy-button" onClick={copy} aria-label={t.copyCode}>
      {copied ? t.copied : t.copy}
    </button>
  );
}
