// Shared by the post page (server) and the editor preview (client).
import GithubSlugger from "github-slugger";
import { toString } from "hast-util-to-string";
import type { Element, Root, RootContent } from "hast";

export type Heading = { depth: 2 | 3; text: string; id: string };

/**
 * Rehype plugin: gives every heading a GitHub-style id ("## Getting started"
 * -> "getting-started", duplicates get "-1", "-2"...). With `collect`, it also
 * records the h2/h3 headings for a table of contents. The post page and the
 * table of contents run the same plugin, so their ids always match.
 */
export function rehypeHeadingIds(options: { collect?: Heading[] } = {}) {
  return () => (tree: Root) => {
    const slugger = new GithubSlugger();
    const visit = (node: Root | RootContent) => {
      if (node.type === "element" && /^h[1-6]$/.test(node.tagName)) {
        const el = node as Element;
        const text = toString(el).trim();
        const id = slugger.slug(text) || "section";
        el.properties = { ...el.properties, id };
        if (options.collect && (el.tagName === "h2" || el.tagName === "h3")) {
          options.collect.push({ depth: el.tagName === "h2" ? 2 : 3, text, id });
        }
        return;
      }
      if ("children" in node) node.children.forEach(visit);
    };
    visit(tree);
  };
}
