"use client";

// Last resort, used only if the site's main layout itself fails. It replaces
// the whole page, so it can't rely on the site's styles.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#0b1020", color: "#e2e8ff" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1>BarTech is having a problem</h1>
          <p>Please try again in a moment.</p>
          <button type="button" onClick={reset} style={{ padding: "10px 18px", borderRadius: 8, border: 0, background: "#38bdf8", color: "#0b1020", fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
