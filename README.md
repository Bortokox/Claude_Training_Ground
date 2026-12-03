# BarTech

A blog about technology, built with **Next.js 16** (App Router) and **React 19**. It has a hidden, password-protected admin panel where you write posts in Markdown, add photos, and publish. No database is needed: posts are JSON files and photos are files on disk.

## Contents

1. [Quick start](#quick-start)
2. [Configuration (`.env.local`)](#configuration-envlocal)
3. [Using the admin panel](#using-the-admin-panel)
4. [Writing posts in Markdown](#writing-posts-in-markdown)
5. [What readers see](#what-readers-see)
6. [How it works](#how-it-works)
7. [Updating your copy](#updating-your-copy)
8. [Backups](#backups)
9. [Going live (deployment)](#going-live-deployment)
10. [Troubleshooting](#troubleshooting)
11. [Project structure](#project-structure)

---

## Quick start

**You need:** [Node.js](https://nodejs.org/) 20.9 or newer (the LTS version is fine) and Git.

1. **Get the code** (skip if you already have the folder):

   ```bash
   git clone -b develop https://github.com/Bortokox/Claude_Training_Ground.git
   cd Claude_Training_Ground
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Create your settings file** by copying the example:

   ```bash
   # Windows PowerShell
   Copy-Item .env.example .env.local
   # macOS / Linux
   cp .env.example .env.local
   ```

   Open `.env.local` and set at least `ADMIN_PASSWORD`, `SESSION_SECRET` and `ADMIN_LOGIN_PATH` (see [Configuration](#configuration-envlocal)).

4. **Start the development server:**

   ```bash
   npm run dev
   ```

5. **Open the blog** at http://localhost:3000 and **log in** at your secret login address, e.g. `http://localhost:3000/your-secret-login-path`.

### npm scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with live reload at http://localhost:3000 |
| `npm run build` | Production build |
| `npm start` | Runs the production build (run `npm run build` first) |
| `npm run typecheck` | Checks the TypeScript code for errors |

---

## Configuration (`.env.local`)

All settings live in `.env.local` in the project folder. This file is **never uploaded to GitHub** (it's git-ignored), so it's the right place for passwords. Don't put real values in `.env.example`: that file is only a template and *is* uploaded. Restart the server after changing settings.

| Setting | Required | What it does |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Yes | The password for the admin panel. Without it, logging in is disabled. |
| `SESSION_SECRET` | Recommended | A long random string used to sign your login cookie. If missing, `ADMIN_PASSWORD` is used instead. Changing it logs you out everywhere. |
| `ADMIN_LOGIN_PATH` | Recommended | The secret address of the login page, e.g. `/my-secret-door`. Must start with `/` and must **not** start with `/admin`. If unset, the login page is at `/admin/login`. |
| `SITE_URL` | When live | Your blog's public address, e.g. `https://bartech.example.com`. Used for link previews, the RSS feed and the sitemap. If unset, the address of the incoming request is used. |
| `DATA_DIR` | No | Where posts and photos are stored. Default: the `data` folder in the project. |
| `PORT` | No | The port for `npm run dev` / `npm start` (default `3000`). |

Example `.env.local`:

```ini
ADMIN_PASSWORD=a-long-password-only-you-know
SESSION_SECRET=paste-a-long-random-string-here
ADMIN_LOGIN_PATH=/bartech-door-7f3k
# SITE_URL=https://bartech.example.com
```

To generate a random `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Using the admin panel

### Logging in

The admin panel is **hidden from visitors**:

- Nothing on the site links to it. The **Admin** link in the header only appears while you're logged in.
- Every `/admin` address shows the normal "Not found" page unless you're logged in.
- The login form only exists at your secret `ADMIN_LOGIN_PATH`. **Bookmark it.**
- Admin pages tell search engines not to index them.

Go to `http://localhost:3000<ADMIN_LOGIN_PATH>`, enter `ADMIN_PASSWORD`, and you land on the posts list. You stay logged in for **7 days** on that browser. **Log out** (top right of the posts list) takes you back to the home page.

After **5 wrong passwords within 15 minutes**, that visitor has to wait **15 minutes** before trying again (the form says *Too many attempts. Try again in N minutes.*), even with the right password. If you lock yourself out, wait, or restart the server, which clears the count.

### The posts list (`/admin`)

Shows every post, newest first, with:

- **Published:** the date the post was first published, or *Not published* for drafts (hover to see when the draft was started).
- **Status:** *Published* (green) or *Draft* (yellow). Posts with autosaved edits that aren't live yet also show **Unsaved edits** (blue).
- **View:** opens the post as readers see it. Drafts can be viewed too, but only by you; they show a "Draft" label.
- **Edit** and **Delete**. Delete moves the post to the [recycle bin](#the-recycle-bin); a bar at the top offers **Undo**.
- Drafts without a title show as *(untitled)*.

Above the list:

- **Filters:** **All**, **Published**, **Drafts**, and **Unsaved edits** (only when some post has them), each with a count.
- **Search box:** filters the list as you type, by title and tags. Every word must match; capitals and accents are ignored. It combines with the filters, e.g. drafts tagged React.

The top buttons are **+ New post**, **Edit About page**, **Settings** and **Log out**. The **🗑 Recycle bin** link is under the list.

On a phone the list becomes one card per post, with big **View** and **Edit** buttons and **Delete** set apart on the right so it's hard to tap by mistake. In the editor, the Save bar shrinks to a single row with a short status (e.g. *Saved 14:03*); **Back to posts** is hidden there, so use **Admin** in the navigation bar.

If a post file in `data/posts` is damaged (for example after editing it by hand), the site keeps working without that post, and a red box at the top of this list names the file and what's wrong with it. Fix the file in a text editor, or restore it from a backup, and the post comes back on the next page load.

### Editing the About page

The **About** link in the navigation bar opens `/about`, a page about you and the blog. Until you edit it, it shows a short default text.

To edit it, click **Edit About page** on the posts list, or the **✏️ Edit this page** link that appears on `/about` while you're logged in. You can set:

- **Title:** e.g. "Hi, I'm Bartek".
- **Photo (optional):** a picture of you or a logo, shown in a circle next to the title. Drag it onto the box or click to choose.
- **Text:** in [Markdown](#writing-posts-in-markdown), with the same photo tools as posts (drag & drop, paste, **📷 Insert photo**) and a **Preview** tab.

Click **Save About page** (or press **Ctrl+S**, **⌘S** on a Mac) to publish your changes; there's no draft step and no autosave for this page. The status next to the buttons shows *Unsaved changes* until you save, and the browser warns you if you try to leave with unsaved changes. **View page** opens `/about` in a new tab.

### The recycle bin

Deleting a post doesn't destroy it: it moves to the recycle bin (`/admin/trash`, linked under the posts list) and disappears from the site.

- **Restore** puts it back exactly as it was, with the same address. A published post goes live again right away. If another post took its address in the meantime, the restored one gets a new address ending in `-2`.
- **Delete forever** removes it now. **Empty bin** does that for every post in the bin. Both ask first and can't be undone.
- After **30 days** in the bin, a post is deleted forever automatically (checked whenever you open the posts list or the bin).
- When a post is deleted forever, its photos are deleted too, **unless another post, a post still in the bin, or the About page uses them**.

### Settings (`/admin/settings`)

| Setting | Used for |
| --- | --- |
| **Blog name** | The logo, browser tabs, link previews, the RSS feed, phone home screens and the footer. In the logo, the last word (or the last capitalized part, like "Tech" in "BarTech") is shown in color. |
| **Tagline** | The line under the name on the home page, and the description search engines and feed readers show. Can be empty. |
| **Language for readers** | **English** or **Polski**. Changes the dates ("3 grudnia 2026"), reading time, buttons, labels, the search page, error pages and the default About text. The form shows an example as you choose. Your posts aren't translated, and the admin panel stays in English. |

Changes are live as soon as you click **Save settings** (or press Ctrl+S). They're stored in `data/pages/settings.json`.

### Writing a post

Click **+ New post** and fill in:

| Field | Notes |
| --- | --- |
| **Title** | Required to publish. It also sets the post's address: "My First Post" becomes `/posts/my-first-post`. The address is shown under the field. |
| **Short description** | Optional. Shown on post cards, in search results, in the RSS feed and in link previews. |
| **Tags** | Optional, comma separated, e.g. `React, Next.js, Tutorial`. Up to 10 tags; duplicates are removed (`react` and `React` count as one). |
| **Cover photo** | Optional. Drag a photo onto the box or click it to choose a file. **Remove** takes it off again. |
| **Content** | The post itself, in [Markdown](#writing-posts-in-markdown). Use the **Write** / **Preview** tabs to see how it will look. The formatting buttons above the text box add the Markdown for you (see below). |

#### Formatting buttons

You don't need to remember Markdown: select some text and click a button above the text box. Clicking the same button again removes the formatting, and **Ctrl+Z** undoes a click like any typing.

| Button | What it does | Shortcut |
| --- | --- | --- |
| **B** / *I* | Bold / italic | Ctrl+B / Ctrl+I |
| **H2** / **H3** | Turns the line into a heading / sub-heading (these build the table of contents) | |
| 🔗 | Makes the selected text a link. Paste the address over the selected `https://`. If you selected an address, it becomes the link and you type its text. | Ctrl+K |
| •≡ / 1≡ | Bulleted / numbered list, for every selected line | |
| ❝ | Quote | |
| `</>` | Code: inline for a few words, a code block if you selected several lines (or are on an empty line) | |

On a Mac, use ⌘ instead of Ctrl. Inside a list or quote, **Enter** starts the next item (numbered lists count up); pressing Enter on an empty item ends the list.

> **Post addresses are fixed once published.** While a post is a draft, its address follows the title. From the moment it's first published, the address never changes: you can rename the post freely, or unpublish and republish it, and links people have shared keep working. Under the Title field the editor shows the current address and whether it's still following the title or already fixed.

### Adding photos to a post

Three ways, all of which insert the photo where your cursor is:

1. **Drag and drop** one or more image files onto the text box.
2. **Paste** an image (for example a screenshot) straight into the text box with Ctrl+V.
3. Click **📷 Insert photo** and pick one or more files.

While a photo uploads you'll see `![Uploading …]()` in the text; it turns into the real image when done. The publish buttons wait until uploads finish.

**Photo descriptions.** Each photo has a short description (alt text) that screen readers read to blind visitors, and that's shown if the photo can't load. Under the text box, **Photo descriptions** lists every photo in the post with a box to type one. It opens by itself and is marked **needs a description** while any photo is missing one. A photo's file name is used as its description only when it means something (`my-desk.jpg` → "my desk"). Camera and screenshot names like `IMG_2034` or `Screenshot 2026-12-03…` are left empty, so you're asked for a real description. In Markdown the description is the part in brackets: `![My desk with two monitors](/uploads/…)`.

Photos must be **JPG, PNG, GIF, WebP or AVIF**, up to **10 MB** each. On upload, BarTech automatically:

- rotates phone photos upright,
- shrinks anything wider than 2400 px,
- removes hidden metadata such as camera details and **GPS location**.

GIFs are kept exactly as uploaded so animations keep working.

### Publishing, drafts and unpublishing

The buttons at the bottom of the editor depend on the post's state:

| Post is… | Buttons |
| --- | --- |
| New or a draft | **Publish**: makes it public. **Save draft**: keeps it hidden. |
| Published | **Save changes**: updates the live post. **Unpublish**: hides it again and turns it back into a draft (asks first). |

**Back to posts** returns to the list. Your work is already autosaved (see below).

### Autosave

You don't need to save while writing. The editor saves to the server about **1.5 seconds after you stop typing** (and at least every 15 seconds while you keep typing). The status at the bottom of the editor tells you what's happening:

| Status | Meaning |
| --- | --- |
| *Autosave on* | Nothing changed yet. |
| *Unsaved changes…* | You just typed; a save is coming. |
| *Saving…* | Saving right now. |
| *Draft saved at 14:03* | Your draft is safe on the server. |
| *Changes autosaved at 14:03, not live until you click Save* | See "published posts" below. |
| *Couldn't autosave… Retrying…* | The server couldn't be reached; it keeps retrying until it can. |
| *You've been logged out…* | Your login expired. Copy your text somewhere safe, log in again, and paste it back. |

How autosave treats each kind of post:

- **New post:** the first autosave creates it as a **draft**, so it appears in the posts list right away (and the address changes to `/admin/edit/…`). If you abandon it, delete it from the list.
- **Draft:** saved directly.
- **Published post:** your edits are stored separately as **unsaved edits**. Readers keep seeing the published version until you click **Save changes**. If you leave and come back, the editor opens with your unsaved edits and a yellow banner; **Discard edits** throws them away and restores the published version.

Press **Ctrl+S** (**⌘S** on a Mac) to save immediately instead of waiting. It does the same as autosave: it never publishes anything, and on a published post your edits stay private until you click **Save changes**.

Safety nets: if you close the tab or click away right after typing, a last save is sent anyway, and the browser asks before closing a page with unsaved changes.

---

## Writing posts in Markdown

Posts use [GitHub-flavored Markdown](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax). The most useful bits:

````markdown
## Section heading            ← appears in the table of contents
### Sub-section heading        ← indented in the table of contents

Plain paragraph with **bold**, *italic*, ~~strikethrough~~ and `inline code`.

[A link](https://example.com)

![Photo description](/uploads/....jpg)   ← added for you by the photo tools

- Bullet list
- Another item

1. Numbered list
2. Second item

- [x] Task done
- [ ] Task to do

> A quote

| Column | Another |
| ------ | ------- |
| Cell   | Cell    |

```ts
// Code block: name the language after the backticks for colors
const hello = (name: string) => `Hi ${name}`;
```
````

Notes:

- **Code highlighting:** put the language right after the opening backticks: `js`, `ts`, `python`, `bash`, `json`, `css`, `html`, `java`, `csharp`, `go`, `rust`, `sql`, `yaml`, and more. Readers get a **Copy** button on each code block.
- **Headings:** use `##` and `###` for sections. The post title is already the main heading, so don't start your text with `#`. With two or more `##`/`###` headings, the post gets a [table of contents](#what-readers-see).
- **HTML is ignored:** raw HTML (like `<div>` or `<script>`) in a post is not rendered. This keeps the site safe.

---

## What readers see

| Page | Address | What's on it |
| --- | --- | --- |
| About | `/about` | The page about you and the blog, edited in the admin panel. |
| Home | `/` | Introduction, a bar of all tags (with post counts), and cards for the published posts, newest first: cover photo, date, reading time, title, description and tags. 12 posts per page; **← Newer** / **Older →** and page numbers at the bottom (`/?page=2`, …). |
| Post | `/posts/<slug>` | The full post with cover photo, date, reading time, tags, a table of contents, a reading progress bar and related posts. |
| Tag | `/tags/<tag>` | All posts with that tag, 12 per page like the home page. Click any `#tag` to get there. |
| Search | `/search` | Search box with results as you type. |
| RSS feed | `/feed.xml` | For feed reader apps. |
| Sitemap / robots | `/sitemap.xml`, `/robots.txt` | For search engines. |

### Features in detail

- **Navigation bar:** the logo (links to the home page), **About**, search and the dark-mode button. It's a dark tech-style bar with a circuit-board pattern and light pulses moving along the traces. It stays at the top while scrolling. The pulses are switched off for visitors whose system asks for reduced motion, and they're drawn by the graphics card, so an open tab doesn't keep repainting the page or draining laptop and phone batteries.
- **Site icon:** a "B" with circuit nodes, used in browser tabs, bookmarks, and when a visitor adds the blog to a phone's home screen (with the name *BarTech* and a matching address-bar color).
- **Share buttons:** under each post, **Copy link** copies the post's address, and on phones (and computers that support it) **Share** opens the device's own share menu: messages, mail, social apps and so on.
- **Back to top:** a round ↑ button appears in the bottom-right corner once you've scrolled well into a post.
- **Keyboard and screen readers:** pressing Tab on any page first shows a **Skip to content** link that jumps past the navigation. Photos have descriptions (see [Adding photos](#adding-photos-to-a-post)).
- **Phones and tablets:** links, tags and buttons are larger on touch screens, so they're easy to tap.
- **Language:** everything readers see is in English or Polish, set in [Settings](#settings-adminsettings).
- **Error pages:** if a page fails to load, visitors see a friendly *Something went wrong* message with **Try again** and **Back to the blog**, inside the normal site layout, instead of a blank error.
- **Dark mode:** follows the visitor's system setting by default. The sun/moon button in the header switches it, and the choice is remembered in that browser.
- **Post dates:** posts show, and are sorted by, the date they were **first published**, not when you started writing them. So a post drafted on Monday and published on Friday shows Friday. Unpublishing and republishing keeps the original publish date.
- **Reading time:** estimated at 220 words per minute; code blocks aren't counted.
- **Reading progress bar:** a thin cyan-to-pink line along the bottom of the navigation bar fills as you read through the post.
- **Table of contents:** built automatically from `##` and `###` headings, for posts with at least two.
  - On wide screens it's a sticky sidebar that highlights the section you're reading.
  - On phones and narrow windows it's a collapsible **On this page** box above the text.
  - Clicking an entry scrolls smoothly to that section.
  - Hovering over a heading shows a **#** link you can copy to share that exact section.
- **Related posts:** up to 3 posts under each post, picked by how many tags they share (then newest first). If no post shares a tag, the section is called **More from BarTech** and shows the latest posts instead.
- **Search:**
  - Open it with the magnifier button or by pressing **`/`** anywhere on the site.
  - It searches titles, tags, descriptions, the text and code. Title matches rank highest, then tags, then the description, then the text.
  - **Every word must match:** "react hooks" only finds posts containing both.
  - Accents and capitals are ignored: "cafe" finds "Café".
  - Matching words are highlighted, with a short excerpt from the post around the match.
  - Drafts never appear. Search results can be shared as links, e.g. `/search?q=react`.
- **Optimized images:** photos are delivered in the right size for each screen, in modern formats (AVIF/WebP), and only load when they're about to scroll into view.
- **Link previews:** when a post is shared on Facebook, X, LinkedIn, Discord, Slack and similar, the preview shows the title, description and cover photo. This needs a correct `SITE_URL` once the site is live.
- **RSS feed:** the 20 latest posts in full, photos included, with tags as categories. The footer has an **RSS feed** link, and feed readers and browser extensions find the feed automatically.
- **Sitemap and robots.txt:** list the home page, the About page, every published post (with cover image) and every tag page, so search engines index the blog. The admin panel is deliberately **not** listed: naming it there would reveal it.

---

## How it works

### Where content is stored

Everything lives in the `data` folder (or `DATA_DIR`). This folder is git-ignored, so **your posts are not on GitHub**: see [Backups](#backups).

```
data/
├── posts/
│   └── 7b5b91c5-7efb-44a2-8d31-9b92899a69f9.json   ← one file per post
├── uploads/
│   └── 3f2a…-2400x1350.jpg                         ← uploaded photos
├── trash/
│   └── 7b5b91c5-….json                            ← posts in the recycle bin (with the date deleted)
└── pages/
    ├── about.json                                  ← the About page (created when first saved)
    └── settings.json                               ← blog name, tagline, language (created when first saved)
```

A post file looks like this:

```json
{
  "id": "7b5b91c5-7efb-44a2-8d31-9b92899a69f9",
  "slug": "my-first-post",
  "title": "My First Post",
  "excerpt": "A short description.",
  "content": "## Hello\n\nThe post in **Markdown**.",
  "coverImage": "/uploads/3f2a…-2400x1350.jpg",
  "tags": ["React", "Tutorial"],
  "published": true,
  "createdAt": "2026-12-03T08:14:00.000Z",
  "updatedAt": "2026-12-03T08:20:00.000Z",
  "publishedAt": "2026-12-03T08:20:00.000Z",
  "pendingChanges": null
}
```

- `slug` is the post's address (`/posts/my-first-post`), made from the title. It follows the title while the post is a draft and is locked once `publishedAt` is set.
- `publishedAt` is when the post was first published (`null` if never). It's the date readers see, and what posts are sorted by; drafts that were never published fall back to `createdAt`. Posts saved before this field existed are treated as published at their `createdAt` if they're live.
- `pendingChanges` holds autosaved edits to a published post that aren't live yet (or `null`).
- Photo file names are random and include the image size (`-2400x1350`), so pages can reserve the right space before the image loads and nothing jumps around.
- Files are written atomically (to a temporary file, then renamed), so a crash mid-save can't leave a half-written post.

You can edit these files by hand, even while the server is running: posts are kept in memory, and each page load only checks the files' modification times and re-reads the ones that changed, so your edit shows up right away. If you break a file's JSON, that post is hidden and the admin panel tells you which file to fix (see [The posts list](#the-posts-list-admin)). The admin panel is still the safer way.

### Security

- **Login:** your password is checked on the server and compared in constant time, which defends against timing attacks. A successful login sets a signed, HTTP-only cookie that page scripts can't read, valid for 7 days. Every admin page, admin action and upload checks that cookie.
- **Hidden admin:** anyone not logged in gets a plain 404 for every `/admin` address, and the real login form is only served at your secret `ADMIN_LOGIN_PATH`.
- **Uploads:** only real images of the allowed types and sizes are accepted. Each gets a new random name, and they're served with headers that stop browsers from treating them as anything else. SVG is not allowed, because SVG files can contain scripts.
- **Posts:** raw HTML in Markdown is ignored, on the site and in the RSS feed.
- **Drafts and unsaved edits** are only visible to you while logged in.
- **Login attempts are limited:** 5 wrong passwords in 15 minutes locks that visitor out for 15 minutes, and each wrong password is answered slowly. If more than 100 wrong passwords arrive in an hour from anywhere, all logins pause until the hour is up, which stops guessing spread over many addresses. The counts are kept in memory, so restarting the server resets them. Visitors are told apart by the address Cloudflare (or another proxy) reports. Still use a long password: the limits slow guessing down, they don't make a short password safe.

### Technology

| Part | Used for |
| --- | --- |
| [Next.js 16](https://nextjs.org/) + React 19 | Pages, routing, server actions, image optimization |
| `react-markdown`, `remark-gfm` | Showing Markdown on the site |
| `unified`, `remark-rehype`, `rehype-stringify` | Turning Markdown into HTML for the RSS feed |
| `rehype-highlight` (highlight.js) | Code colors |
| `github-slugger` | Heading anchors (`#getting-started`) for the table of contents |
| `sharp` | Rotating, resizing and cleaning uploaded photos |
| Plain CSS (`app/globals.css`) | All styling, light and dark themes |

---

## Updating your copy

When new changes are pushed to GitHub, update your local folder:

1. Stop the dev server (Ctrl+C).
2. Download the changes:

   ```bash
   git pull origin develop
   ```

3. Install any new packages:

   ```bash
   npm install
   ```

4. Clear the old build and restart:

   ```bash
   # Windows PowerShell
   Remove-Item -Recurse -Force .next
   # macOS / Linux
   rm -rf .next
   ```

   ```bash
   npm run dev
   ```

5. Hard-refresh the browser (**Ctrl+F5**).

Check you're up to date with `git log --oneline -1`: it shows the latest change.

---

## Backups

Your posts and photos only exist in the `data` folder, so back it up regularly. Copy the whole folder somewhere safe, e.g. a cloud drive or another disk:

```powershell
# Windows PowerShell: creates e.g. bartech-backup-2026-12-03.zip
Compress-Archive -Path data -DestinationPath "bartech-backup-$(Get-Date -Format yyyy-MM-dd).zip"
```

```bash
# macOS / Linux
tar czf "bartech-backup-$(date +%F).tar.gz" data
```

To restore, stop the server and put the folder back as `data`.

> Posts in the recycle bin are in `data/trash`, so a backup includes them too. Photos are deleted only when a post is deleted forever, and only if nothing else uses them. Photos you uploaded to a post but then removed from its text stay in `data/uploads`; they're harmless.

---

## Going live (deployment)

BarTech writes posts and photos to disk, so it needs hosting with a **persistent disk**:

- **Works:** a VPS (Hetzner, DigitalOcean, Linode…), a home server, or platforms with persistent volumes (Railway, Fly.io, Render with a disk).
- **Doesn't work:** serverless hosts like Vercel or Netlify. They discard files written at runtime, so your posts and photos would vanish.

General steps on a server:

1. Install Node.js 20.9+ and Git, then clone the repository.
2. Create `.env.local` with a strong `ADMIN_PASSWORD`, a random `SESSION_SECRET`, a hard-to-guess `ADMIN_LOGIN_PATH` and your real `SITE_URL` (with `https://`).
3. Build and start:

   ```bash
   npm ci
   npm run build
   npm start
   ```

4. Keep it running with a process manager (e.g. `pm2` or a systemd service), and put a reverse proxy such as Caddy or nginx in front for HTTPS.
5. Point `DATA_DIR` at a folder that's backed up, or back up `data` regularly.
6. Submit `https://<your-site>/sitemap.xml` to [Google Search Console](https://search.google.com/search-console) and Bing Webmaster Tools.

The login cookie is only sent over HTTPS in production, so use HTTPS.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| **I don't see the latest changes** | Follow [Updating your copy](#updating-your-copy). Make sure you're on the `develop` branch (`git branch`). |
| **`git pull` says local changes would be overwritten** | Usually because `.env.example` was edited. Move your settings into `.env.local`, then run `git restore .env.example` and pull again. |
| **"No admin password is set"** | Add `ADMIN_PASSWORD` to `.env.local` and restart the server. |
| **I forgot the login address or password** | Both are in `.env.local` (`ADMIN_LOGIN_PATH` and `ADMIN_PASSWORD`). Change them there and restart if needed. |
| **`/admin` shows "Not found"** | That's on purpose when you're not logged in. Log in at your `ADMIN_LOGIN_PATH` first. |
| **"Slow filesystem detected" warning** | Harmless, but makes the dev server slower. Usually antivirus scanning: add the project folder to Windows Defender's exclusions. Also avoid network drives and OneDrive/Dropbox folders. |
| **Port 3000 is already in use** | Another server is still running: close it, or use another port (`$env:PORT=3001; npm run dev` in PowerShell, `PORT=3001 npm run dev` on macOS/Linux). |
| **Photo upload fails** | Check the file is JPG, PNG, GIF, WebP or AVIF and under 10 MB. HEIC photos from iPhones aren't supported: export them as JPG first. |
| **Link previews show the wrong address** | Set `SITE_URL` to your public address and restart. |
| **A post's old link stopped working** | Published posts keep their address, so this only happens to posts renamed before that rule existed. Changing the title back (while it's a draft) restores the old address. |
| **"Too many attempts"** when logging in | Wait the number of minutes shown, or restart the server to clear the lock. |
| **A post disappeared / red box on the posts list** | Its file in `data/posts` is damaged. The box names the file and the problem; fix it in a text editor or restore it from a backup. |
| **Errors after updating** | Run `npm install`, delete the `.next` folder, and restart. |

---

## Project structure

```
app/                         Pages and server routes (Next.js App Router)
├── page.tsx                 Home page
├── layout.tsx               Header, footer, theme, site-wide metadata
├── globals.css              All styles (light/dark theme, nav bar, editor…)
├── posts/[slug]/page.tsx    Post page (table of contents, progress bar, related posts)
├── tags/[tag]/page.tsx      Tag page
├── search/page.tsx          Search page
├── about/page.tsx           About page
├── feed.xml/route.ts        RSS feed
├── sitemap.ts, robots.ts    Sitemap and robots.txt
├── manifest.ts              Home-screen name, icons and colors for phones
├── icon.svg, favicon.ico, apple-icon.png   Site icons
├── error.tsx, global-error.tsx             "Something went wrong" pages
├── uploads/[name]/route.ts  Serves uploaded photos
├── api/upload/route.ts      Photo upload (admin only)
├── api/autosave/route.ts    Autosave (admin only)
└── admin/                   Admin panel: list, new, edit, about, settings, trash, login, server actions
components/                  React components (editor, cards, table of contents, …)
lib/                         Logic: posts storage, recycle bin, auth, search, Markdown helpers, settings,
                             translations (i18n.ts: add or change reader-facing text here)
public/images/circuit.svg    Circuit-board pattern used in the navigation bar
public/icons/                Larger icons for phone home screens
proxy.ts                     Hides the admin panel and serves the secret login path
next.config.ts               Next.js settings (image optimization)
.env.example                 Template for your .env.local settings
data/                        Your posts and photos (created automatically, not in Git)
```
