import "server-only";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";

type HastNode = { type: string; properties?: Record<string, unknown>; children?: HastNode[] };

/** Rewrites "/uploads/x.jpg" style links to absolute URLs (feed readers need them). */
function absoluteUrls(baseUrl: string) {
  const fix = (node: HastNode) => {
    for (const attr of ["src", "href"]) {
      const value = node.properties?.[attr];
      if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
        node.properties![attr] = baseUrl + value;
      }
    }
    node.children?.forEach(fix);
  };
  return () => (tree: HastNode) => fix(tree);
}

/** Markdown -> HTML for the RSS feed. Raw HTML in posts is dropped, as on the site. */
export async function markdownToHtml(markdown: string, baseUrl: string) {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(absoluteUrls(baseUrl))
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}
