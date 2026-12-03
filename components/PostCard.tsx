import Link from "next/link";
import { postDate, type Post } from "@/lib/posts";
import { formatDate, readingMinutes } from "@/lib/format";
import { getLocale } from "@/lib/settings";
import BlogImage from "./BlogImage";
import TagList from "./TagList";

export default async function PostCard({ post, preload }: { post: Post; preload?: boolean }) {
  const { settings, lang, t } = await getLocale();
  return (
    <article className="post-card">
      <div className="post-card-image">
        {post.coverImage ? (
          <BlogImage
            src={post.coverImage}
            alt=""
            sizes="(max-width: 700px) 100vw, (max-width: 1040px) 50vw, 340px"
            preload={preload}
          />
        ) : (
          <div className="placeholder">{settings.siteName}</div>
        )}
      </div>
      <div className="post-card-body">
        <p className="meta">
          <time dateTime={postDate(post)}>{formatDate(postDate(post), lang)}</time> · {t.minRead(readingMinutes(post.content))}
        </p>
        <h2>
          {/* The ::after of this link stretches over the whole card. */}
          <Link href={`/posts/${post.slug}`} className="stretched-link">
            {post.title}
          </Link>
        </h2>
        {post.excerpt && <p>{post.excerpt}</p>}
        <TagList tags={post.tags} />
      </div>
    </article>
  );
}
