"use client";

import { useEffect, useRef, useState } from "react";
import type { Heading } from "@/lib/headings";
import { useT } from "./I18nProvider";

const HEADER_OFFSET = 96; // sticky nav bar + a little breathing room

/** Id of the section being read: the last heading scrolled past. */
function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = ids[0] ?? "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= HEADER_OFFSET + 8) current = id;
      }
      // At the very bottom, the last section is the one being read.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        const article = document.getElementById("article");
        if (article && article.getBoundingClientRect().bottom <= window.innerHeight) current = ids[ids.length - 1];
      }
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids]);

  return active;
}

function TocList({ headings, active, onNavigate }: { headings: Heading[]; active: string; onNavigate?: () => void }) {
  return (
    <ol className="toc-list">
      {headings.map((h) => (
        <li key={h.id} className={`toc-item depth-${h.depth}`}>
          <a
            href={`#${h.id}`}
            className={h.id === active ? "active" : undefined}
            aria-current={h.id === active ? "location" : undefined}
            onClick={() => {
              history.replaceState(null, "", `#${h.id}`);
              onNavigate?.();
            }}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * "sidebar": sticky list beside the article on wide screens.
 * "inline": collapsible box above the article on narrower screens.
 * CSS shows one or the other.
 */
export default function TableOfContents({ headings, variant }: { headings: Heading[]; variant: "sidebar" | "inline" }) {
  const [ids] = useState(() => headings.map((h) => h.id));
  const active = useActiveHeading(ids);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const t = useT();

  if (variant === "inline") {
    return (
      <details ref={detailsRef} className="toc toc-inline">
        <summary>{t.onThisPage}</summary>
        <TocList headings={headings} active={active} onNavigate={() => detailsRef.current?.removeAttribute("open")} />
      </details>
    );
  }

  return (
    <nav className="toc toc-sidebar" aria-label={t.tableOfContents}>
      <p className="toc-title">{t.onThisPage}</p>
      <TocList headings={headings} active={active} />
    </nav>
  );
}
