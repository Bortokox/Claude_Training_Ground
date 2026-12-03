import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty">
      <h1>Not found</h1>
      <p>
        That page doesn&apos;t exist. <Link href="/">Back to the blog</Link>
      </p>
    </div>
  );
}
