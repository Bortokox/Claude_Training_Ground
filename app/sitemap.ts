import type { MetadataRoute } from "next";
import { getAllTags, getPublishedPosts } from "@/lib/posts";
import { getSiteUrl } from "@/lib/site";
import { getAboutPage } from "@/lib/about";

// Built on each request so new posts show up right away.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSiteUrl();
  const [posts, tags, about] = await Promise.all([getPublishedPosts(), getAllTags(), getAboutPage()]);
  const latest = posts[0]?.updatedAt;

  return [
    { url: site, lastModified: latest, changeFrequency: "daily", priority: 1 },
    { url: `${site}/about`, lastModified: about.updatedAt ?? undefined, changeFrequency: "monthly", priority: 0.6 },
    ...posts.map((post) => ({
      url: `${site}/posts/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: post.coverImage ? [site + post.coverImage] : undefined,
    })),
    ...tags.map((tag) => ({
      url: `${site}/tags/${tag.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
