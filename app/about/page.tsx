import type { Metadata } from "next";
import Link from "next/link";
import Markdown from "@/components/Markdown";
import BlogImage from "@/components/BlogImage";
import { getAboutPage } from "@/lib/about";
import { isAdmin } from "@/lib/auth";
import { plainText } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getAboutPage();
  const description = plainText(page.content).slice(0, 160);
  return {
    title: page.title,
    description,
    openGraph: { title: page.title, description, images: page.photo ? [page.photo] : undefined },
  };
}

export default async function AboutPage() {
  const page = await getAboutPage();

  return (
    <article className="post about">
      {(await isAdmin()) && (
        <p className="admin-hint">
          <Link href="/admin/about">✏️ Edit this page</Link>
        </p>
      )}
      <header className="about-header">
        {page.photo && (
          <BlogImage src={page.photo} alt="" className="about-photo" sizes="160px" preload />
        )}
        <h1>{page.title}</h1>
      </header>
      <Markdown>{page.content}</Markdown>
    </article>
  );
}
