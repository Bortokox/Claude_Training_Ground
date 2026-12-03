import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BarTech", template: "%s · BarTech" },
  description: "BarTech — a blog about tech.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="logo">
              Bar<span>Tech</span>
            </Link>
            <nav>
              <Link href="/">Blog</Link>
              {(await isAdmin()) && <Link href="/admin">Admin</Link>}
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
