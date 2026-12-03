"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "./I18nProvider";

/** Updates the results as you type. Also works as a plain form without JS. */
export default function SearchBox({ initialQuery }: { initialQuery: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function update(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const q = value.trim();
      startTransition(() => router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, { scroll: false }));
    }, 200);
  }

  return (
    <form action="/search" role="search" className="search-box" onSubmit={(e) => e.preventDefault()}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="q"
        value={query}
        onChange={(e) => update(e.target.value)}
        placeholder={t.searchPlaceholder}
        aria-label={t.searchLabel}
        autoFocus
        autoComplete="off"
      />
      {isPending && <span className="spinner" aria-label={t.searching} />}
    </form>
  );
}
