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

- Public home page with post cards (cover photo, date, short description)
- Post pages rendered from Markdown (GitHub-flavored: tables, task lists, code blocks)
- Admin panel: create, edit, delete posts; publish or keep as draft
- Cover photo upload and **Insert photo** button that uploads an image and drops it into the post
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

> Note: because content is written to local disk, host BarTech somewhere with a persistent filesystem (your own machine, a VPS, Docker with a volume). Serverless hosts like Vercel do not keep written files.
