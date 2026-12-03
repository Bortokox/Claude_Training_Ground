import Link from "next/link";
import { slugify } from "@/lib/format";

export default function TagList({ tags, className = "" }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul className={`tag-list ${className}`}>
      {tags.map((tag) => (
        <li key={tag}>
          <Link href={`/tags/${slugify(tag)}`} className="tag">
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
