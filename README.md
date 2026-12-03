# BarTech

A simple blog built with Next.js (App Router) and React, with a password-protected admin panel for writing posts in Markdown and uploading photos.

## Getting started

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD, SESSION_SECRET and ADMIN_LOGIN_PATH
npm run dev
```

- Blog: http://localhost:3000
- Admin: log in at your secret `ADMIN_LOGIN_PATH`, e.g. http://localhost:3000/change-this-secret-door

For production: `npm run build && npm start`.

## Features

- Home page with post cards (cover photo, date, reading time, tags) and a tag bar
- Tag pages (`/tags/<tag>`) listing every post with that tag
- Search (`/search`): results update as you type, matching words are highlighted, ignores accents, and searches titles, tags, descriptions, text and code. Press `/` anywhere to jump to it
- RSS feed at `/feed.xml` with the 20 latest posts in full (photos included), linked in the footer and auto-discovered by feed readers
- `sitemap.xml` (home, posts with cover images, tag pages) and `robots.txt` for search engines
- Related posts under each post (posts sharing tags; otherwise the latest posts)
- Post pages rendered from Markdown (GitHub-flavored: tables, task lists, code blocks)
- Reading progress bar along the navigation bar on post pages
- Table of contents built from a post's `##`/`###` headings (2 or more): a sticky sidebar that highlights the section you're reading on wide screens, a collapsible "On this page" box on narrow ones. Every heading also gets a `#` link to share that section
- Syntax-highlighted code blocks with a **Copy** button (write ```` ```ts ````, ```` ```python ````, ...)
- Dark mode: follows your system setting, with a toggle in the header that remembers your choice
- Link previews (Open Graph / Twitter cards) with title, description and cover photo when posts are shared
- Optimized images: photos are resized per screen, served as AVIF/WebP and lazy-loaded
- Admin panel: create, edit, delete posts; **Publish** / **Save draft** / **Unpublish**; tags
- Autosave while you type (about 1.5 s after you stop, at least every 15 s):
  - new posts and drafts are saved as drafts (new posts appear in the list right away)
  - edits to a published post are kept as private "unsaved edits"; readers see the live version until you click **Save changes**, and you can **Discard edits**
  - a last save is sent if you close the tab or leave the editor; failed saves retry automatically
- Photos: drag & drop or paste straight into the editor, or use **Insert photo** (multiple at once)
- Uploaded photos are auto-rotated, capped at 2400 px wide, and stripped of EXIF/GPS metadata
- Live Markdown preview
- Drafts are hidden from visitors but viewable by the logged-in admin

## Hidden admin panel

Visitors never see the admin panel:

- There are no links to it. The **Admin** link in the header appears only while you're logged in.
- Every `/admin` URL returns a normal 404 page unless you're logged in.
- The login form lives only at your secret `ADMIN_LOGIN_PATH` (if unset, it falls back to `/admin/login`).
- Admin pages are marked `noindex` so search engines skip them.

Bookmark your secret login URL. After logging out you're sent back to the home page.

## How it works

| What | Where |
| --- | --- |
| Posts | One JSON file per post in `data/posts/` |
| Photos | `data/uploads/`, served at `/uploads/<file>` |
| Admin login | Secret URL from `ADMIN_LOGIN_PATH` + `ADMIN_PASSWORD`; a signed, HTTP-only cookie keeps you logged in for 7 days |

Change the storage location with `DATA_DIR`. The `data/` folder is git-ignored; back it up to keep your content.

Uploads accept JPG, PNG, GIF, WebP and AVIF up to 10 MB.

Set `SITE_URL` to your blog's public address in production (e.g. `https://bartech.example.com`). It's used for link previews, the RSS feed and the sitemap; without it, the address of the incoming request is used.

After going live, submit `https://<your-site>/sitemap.xml` in [Google Search Console](https://search.google.com/search-console) and Bing Webmaster Tools.

> Note: because content is written to local disk, host BarTech somewhere with a persistent filesystem (your own machine, a VPS, Docker with a volume). Serverless hosts like Vercel do not keep written files.
