"use client";

import { useEffect } from "react";
import Link from "next/link";

// Shown instead of a blank "Internal Server Error" when a page fails.
// The header and footer stay, so visitors can still get around.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="empty">
      <h1>Something went wrong</h1>
      <p>This page couldn&apos;t be loaded. It may be a temporary problem, so try again in a moment.</p>
      <p className="actions" style={{ justifyContent: "center" }}>
        <button type="button" className="btn primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn">
          Back to the blog
        </Link>
      </p>
      {error.digest && <p className="muted"><small>Error code: {error.digest}</small></p>}
    </div>
  );
}
