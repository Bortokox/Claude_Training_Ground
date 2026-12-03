import { getPublishedPosts, postDate } from "@/lib/posts";
import { markdownToHtml } from "@/lib/markdown-html";
import { getSiteUrl } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const FEED_SIZE = 20;

const escapeXml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

// "]]>" would end a CDATA section early, so split it across two sections.
const cdata = (s: string) => `<![CDATA[${s.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;

/** RSS 2.0 feed of the latest posts, with full content. */
export async function GET() {
  const site = await getSiteUrl();
  const { siteName, tagline, language } = await getSettings();
  const posts = (await getPublishedPosts()).slice(0, FEED_SIZE);

  const items = await Promise.all(
    posts.map(async (post) => {
      const url = `${site}/posts/${post.slug}`;
      const cover = post.coverImage ? `<p><img src="${escapeXml(site + post.coverImage)}" alt="" /></p>` : "";
      const html = cover + (await markdownToHtml(post.content, site));
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${new Date(postDate(post)).toUTCString()}</pubDate>
${post.excerpt ? `      <description>${escapeXml(post.excerpt)}</description>\n` : ""}${post.tags
        .map((t) => `      <category>${escapeXml(t)}</category>\n`)
        .join("")}      <content:encoded>${cdata(html)}</content:encoded>
    </item>`;
    }),
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${escapeXml(site)}</link>
    <description>${escapeXml(tagline || siteName)}</description>
    <language>${language}</language>
    <atom:link href="${escapeXml(site)}/feed.xml" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${new Date(posts[0].updatedAt).toUTCString()}</lastBuildDate>\n` : ""}${items.join("\n")}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=600",
    },
  });
}
