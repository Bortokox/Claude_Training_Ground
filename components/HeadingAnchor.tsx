"use client";

import { useT } from "./I18nProvider";

/** "#" link next to section headings, handy for sharing a section. */
export default function HeadingAnchor({ id }: { id: string }) {
  const t = useT();
  return (
    <a href={`#${id}`} className="heading-anchor" aria-label={t.linkToSection}>
      #
    </a>
  );
}
