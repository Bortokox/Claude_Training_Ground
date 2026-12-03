import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import ThemeToggle from "@/components/ThemeToggle";
import SearchShortcut from "@/components/SearchShortcut";
import { I18nProvider } from "@/components/I18nProvider";
import { feedAlternate, getSiteUrl, splitLogo } from "@/lib/site";
import { getLocale } from "@/lib/settings";
import { LANGUAGES } from "@/lib/i18n";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { settings, lang } = await getLocale();
  const { siteName, tagline } = settings;
  return {
    // Base for absolute URLs in link previews and the feed link (SITE_URL, or the current address).
    metadataBase: new URL(await getSiteUrl()),
    title: { default: siteName, template: `%s · ${siteName}` },
    description: tagline ? `${siteName} — ${tagline.charAt(0).toLowerCase()}${tagline.slice(1)}` : siteName,
    openGraph: { siteName, type: "website", locale: LANGUAGES[lang].openGraph },
    twitter: { card: "summary_large_image" },
    // Lets browsers and feed readers discover the RSS feed automatically.
    alternates: { types: feedAlternate(siteName) },
  };
}

// Colors the browser's address bar on phones to match the navigation bar.
export const viewport: Viewport = { themeColor: "#0d1640" };

// Applies the saved theme before the page paints, so there's no flash.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { settings, lang, t } = await getLocale();
  const [logoStart, logoEnd] = splitLogo(settings.siteName);
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <I18nProvider lang={lang}>
          {/* First thing keyboard and screen-reader users reach: jumps past the navigation. */}
          <a href="#main" className="skip-link">
            {t.skipToContent}
          </a>
          <header className="site-header">
            <div className="nav-pulse" aria-hidden="true">
              <span />
            </div>
            <div className="container header-inner">
              <Link href="/" className="logo">
                {logoStart}
                {logoEnd && <span>{logoEnd}</span>}
              </Link>
              <nav>
                <Link href="/about">{t.about}</Link>
                {(await isAdmin()) && <Link href="/admin">Admin</Link>}
                <SearchShortcut />
                <ThemeToggle />
              </nav>
            </div>
          </header>
          <main className="container" id="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="site-footer">
            <div className="container footer-inner">
              <span>
                © {new Date().getFullYear()} {settings.siteName}
              </span>
              <a href="/feed.xml" className="rss-link">
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <circle cx="5" cy="19" r="2" fill="currentColor" />
                  <path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                {t.rssFeed}
              </a>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
