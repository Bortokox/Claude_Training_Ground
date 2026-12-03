import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import ThemeToggle from "@/components/ThemeToggle";
import SearchShortcut from "@/components/SearchShortcut";
import { FEED_ALTERNATE, SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/site";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    // Base for absolute URLs in link previews and the feed link (SITE_URL, or the current address).
    metadataBase: new URL(await getSiteUrl()),
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: `${SITE_NAME} — ${SITE_DESCRIPTION.charAt(0).toLowerCase()}${SITE_DESCRIPTION.slice(1)}`,
    openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
    twitter: { card: "summary_large_image" },
    // Lets browsers and feed readers discover the RSS feed automatically.
    alternates: { types: FEED_ALTERNATE },
  };
}

// Colors the browser's address bar on phones to match the navigation bar.
export const viewport: Viewport = { themeColor: "#0d1640" };

// Applies the saved theme before the page paints, so there's no flash.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <header className="site-header">
          <div className="nav-pulse" aria-hidden="true">
            <span />
          </div>
          <div className="container header-inner">
            <Link href="/" className="logo">
              Bar<span>Tech</span>
            </Link>
            <nav>
              <Link href="/about">About</Link>
              {(await isAdmin()) && <Link href="/admin">Admin</Link>}
              <SearchShortcut />
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <span>© {new Date().getFullYear()} BarTech</span>
            <a href="/feed.xml" className="rss-link">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <circle cx="5" cy="19" r="2" fill="currentColor" />
                <path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              RSS feed
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
