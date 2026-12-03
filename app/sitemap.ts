import type { MetadataRoute } from "next";
import { getAllTags, getPublishedPosts } from "@/lib/posts";
import { getSiteUrl } from "@/lib/site";

// Built on each request so new posts show up right away.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSiteUrl();
  const [posts, tags] = await Promise.all([getPublishedPosts(), getAllTags()]);
  const latest = posts[0]?.updatedAt;

  return [
    { url: site, lastModified: latest, changeFrequency: "daily", priority: 1 },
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
