"use client";

import { useEffect, useState } from "react";
import { useT } from "./I18nProvider";

/**
 * "Share" opens the phone's (or computer's) own share menu, where supported.
 * "Copy link" works everywhere.
 */
export default function ShareButtons({ title, path }: { title: string; path: string }) {
  const t = useT();
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  const url = () => new URL(path, window.location.origin).toString();

  async function share() {
    try {
      await navigator.share({ title, url: url() });
    } catch {
      // Closing the share menu counts as an error; nothing to do.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
    } catch {
      // Older browsers or no permission: fall back to a hidden text box.
      const box = Object.assign(document.createElement("textarea"), { value: url() });
      document.body.append(box);
      box.select();
      document.execCommand("copy");
      box.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="share" role="group" aria-label={t.sharePost}>
      <span className="share-label">{t.sharePost}</span>
      {canShare && (
        <button type="button" className="btn" onClick={share}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.share}
        </button>
      )}
      <button type="button" className="btn" onClick={copy} aria-live="polite">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {copied ? t.linkCopied : t.copyLink}
      </button>
    </div>
  );
}
