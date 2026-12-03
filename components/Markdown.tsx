import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { rehypeHeadingIds } from "@/lib/headings";
import BlogImage from "./BlogImage";
import CopyButton from "./CopyButton";

const components: Components = {
  pre: ({ children }) => (
    <div className="code-block">
      <pre>{children}</pre>
      <CopyButton />
    </div>
  ),
  // "#" link next to section headings, handy for sharing a section.
  h2: ({ id, children }) => (
    <h2 id={id}>
      {children}
      {id && <a href={`#${id}`} className="heading-anchor" aria-label="Link to this section">#</a>}
    </h2>
  ),
  h3: ({ id, children }) => (
    <h3 id={id}>
      {children}
      {id && <a href={`#${id}`} className="heading-anchor" aria-label="Link to this section">#</a>}
    </h3>
  ),
  img: ({ src, alt }) => (typeof src === "string" ? <BlogImage src={src} alt={alt ?? ""} /> : null),
};

// Raw HTML in posts is ignored (react-markdown's safe default).
// Code blocks are highlighted when a language is given, e.g. ```ts
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHeadingIds(), rehypeHighlight]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
