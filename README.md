# BarTech

A simple blog built with Next.js (App Router) and React, with a password-protected admin panel for writing posts in Markdown and uploading photos.

## Getting started

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

- Blog: http://localhost:3000
- Admin: http://localhost:3000/admin

For production: `npm run build && npm start`.

## Features

- Public home page with post cards (cover photo, date, short description)
- Post pages rendered from Markdown (GitHub-flavored: tables, task lists, code blocks)
- Admin panel: create, edit, delete posts; publish or keep as draft
- Cover photo upload and **Insert photo** button that uploads an image and drops it into the post
- Live Markdown preview
- Drafts are hidden from visitors but viewable by the logged-in admin

## How it works

| What | Where |
| --- | --- |
| Posts | One JSON file per post in `data/posts/` |
| Photos | `data/uploads/`, served at `/uploads/<file>` |
| Admin login | `ADMIN_PASSWORD` env var; a signed, HTTP-only cookie keeps you logged in for 7 days |

Change the storage location with `DATA_DIR`. The `data/` folder is git-ignored; back it up to keep your content.

Uploads accept JPG, PNG, GIF, WebP and AVIF up to 10 MB.

> Note: because content is written to local disk, host BarTech somewhere with a persistent filesystem (your own machine, a VPS, Docker with a volume). Serverless hosts like Vercel do not keep written files.
