import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import ThemeToggle from "@/components/ThemeToggle";
import SearchShortcut from "@/components/SearchShortcut";
import "./globals.css";

export const metadata: Metadata = {
  // Used to build absolute URLs for social previews. Set SITE_URL in production.
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "BarTech", template: "%s · BarTech" },
  description: "BarTech — notes, guides and stories about technology.",
  openGraph: { siteName: "BarTech", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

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
          <div className="container header-inner">
            <Link href="/" className="logo">
              Bar<span>Tech</span>
            </Link>
            <nav>
              <Link href="/">Blog</Link>
              {(await isAdmin()) && <Link href="/admin">Admin</Link>}
              <SearchShortcut />
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">
          <div className="container">© {new Date().getFullYear()} BarTech</div>
        </footer>
      </body>
    </html>
  );
}
