"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useT } from "@/components/I18nProvider";

// Shown instead of a blank "Internal Server Error" when a page fails.
// The header and footer stay, so visitors can still get around.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => console.error(error), [error]);
  return (
    <div className="empty">
      <h1>{t.errorTitle}</h1>
      <p>{t.errorText}</p>
      <p className="actions" style={{ justifyContent: "center" }}>
        <button type="button" className="btn primary" onClick={reset}>
          {t.tryAgain}
        </button>
        <Link href="/" className="btn">
          {t.backToBlog}
        </Link>
      </p>
      {error.digest && <p className="muted"><small>{t.errorCode}: {error.digest}</small></p>}
    </div>
  );
}
