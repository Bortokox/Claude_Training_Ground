import "server-only";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import { rehypeHeadingIds, type Heading } from "./headings";

/** The ## and ### headings of a post, with the ids they get on the page. */
export function extractHeadings(markdown: string): Heading[] {
  const headings: Heading[] = [];
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeHeadingIds({ collect: headings }));
  processor.runSync(processor.parse(markdown));
  return headings;
}
