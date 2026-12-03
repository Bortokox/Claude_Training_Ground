"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** Filters the admin posts list as you type (title and tags). Works as a plain form without JS too. */
export default function AdminSearch({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function update(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const next = new URLSearchParams(params);
      next.delete("deleted");
      next.delete("restored");
      if (value.trim()) next.set("q", value.trim());
      else next.delete("q");
      startTransition(() => router.replace(next.size ? `/admin?${next}` : "/admin", { scroll: false }));
    }, 200);
  }

  return (
    <form action="/admin" role="search" className="admin-search" onSubmit={(e) => e.preventDefault()}>
      {params.get("show") && <input type="hidden" name="show" value={params.get("show")!} />}
      <input
        type="search"
        name="q"
        value={query}
        onChange={(e) => update(e.target.value)}
        placeholder="Search titles and tags"
        aria-label="Search posts"
        autoComplete="off"
      />
    </form>
  );
}
