# Public blog and private share

The blog presents published articles with a highlighted latest post and renders full markdown posts including headings, code blocks, math, Mermaid diagrams, and metrics grids. Draft or unlisted posts can also be shared via `/share/[token]` with copy-markdown and PDF export controls.

## Sub-features

* `blog-index`: Displays the newest post as a featured card (`latest`) and remaining posts below on `/blog`, or an empty state when none exist.
* `blog-detail`: Renders `/blog/[slug]` with back link to `/blog`, metadata, cover image, `Prose` markdown, desktop `Toc`, and Vim reading motions.
* `reader-vim-motions`: Supports `j`/`k` smooth scroll, `gg`/`G` top/bottom jumps, `Space+e` TOC focus toggle (`lg+` with headings), and `/` top-right regex smartcase search bar (`Enter` blurs into `n`/`Shift+N` match cycling, `Esc` clears) on `/blog/[slug]` and `/share/[token]`.
* `blog-rich-blocks`: Renders fenced `mermaid`, `katex`/`math`, and `metrics`/`stats` blocks plus syntax-highlighted code and GFM tables.
* `media-preview-morph`: Clicking blog cover images, inline `Prose` images, or `MermaidDiagram` charts opens `MediaPreviewModal` with a FLIP origin-morph transition from the clicked element into the centered preview stage and back on close (fade-only under `prefers-reduced-motion: reduce`), with zoom, rotate, pan, reset, expand, and download controls.
* `share-view`: Renders a post privately at `/share/[token]` without requiring public listing status.
* `share-copy`: Copies rich markdown content from the private share toolbar (`Copy` → `Copied`).
* `share-export-pdf`: Generates and downloads a PDF of the post from the private share toolbar (`Export PDF`).

## How to get to it (user POV)

* Choose `Blog` in the navbar or footer to open `/blog`.
* Click a blog preview item on `/` to open `/blog/[slug]`.
* Open a private share URL `/share/<token>` copied from Studio.

## Driving it with Playwright MCP

Preconditions: App is reachable at `http://127.0.0.1:3000` with at least one published blog post containing headings (and optionally tables, Mermaid, or KaTeX blocks), plus one valid `shareToken` for share-route checks.

* Open blog index: `browser_navigate` to `http://127.0.0.1:3000/blog` and `browser_snapshot` → Featured `latest` card (if posts exist) and subsequent posts render with titles, dates, and read times.
* Open post detail: Click a post link via `browser_click`, then `browser_snapshot` → URL matches `/blog/<slug>`, article body renders inside `Prose`, and back link points to `/blog`.
* Preview image or Mermaid chart: Click the cover image, an inline `Prose` image, or a Mermaid diagram on `/blog/<slug>` → `MediaPreviewModal` morphs out from the clicked element's bounding rect with toolbar controls (`Zoom out`, `Zoom in`, `Rotate left`, `Rotate right`, `Reset view`, `Download media`, `Expand preview`, `Close preview`). Press `Escape` or click `Close preview` → Modal morphs back to the source element and unmounts cleanly.
* Check TOC anchors: At `>= 1024px`, click a heading link inside `Toc` → Heading slug matches the rendered heading `id` and scrolls into view.
* Test Vim motions and search: Press `j`/`k` to scroll down/up, `gg`/`G` for top/bottom, `Space` then `e` on `>= 1024px` to focus the `Toc` sidebar (press `j`/`k` to move the coral focus ring, `Enter` to jump and exit), and `/` to open the top-right `Search article` bar (type a regex query, verify live highlights and `current/total` counter, press `Enter` to blur into `n`/`Shift+N` match cycling, then `Escape` to clear highlights and close).
* Open share link: `browser_navigate` to `http://127.0.0.1:3000/share/<token>` and `browser_snapshot` → Private share banner/controls appear along with `Copy` and `Export PDF` buttons.
* Copy markdown: Click button with accessible name `Copy` via `browser_click` → Accessible label briefly switches to `Copied`.
* Export PDF: Click button `Export PDF` via `browser_click` → Button shows `Exporting...` while generating the PDF, then returns to `Export PDF` without error toast.

## Gotchas

* `Copy` and `Export PDF` controls only render when `privateShare` is true (`/share/[token]`), not on standard `/blog/[slug]` pages.
* `Toc` is hidden below `lg` (`1024px`) viewports; `Space+e` is ignored when `Toc` is hidden or a post has no headings.
* Regex search uses Vim smartcase (case-insensitive unless uppercase is present) and skips metadata, tags, author bio, Mermaid diagrams, and KaTeX mathml annotations.
* Reader search bar carries `data-pdf-hide="true"` so exported PDFs omit it.
* Heading slugs must match `github-slugger` output; if a TOC link does not scroll, check duplicate or punctuated headings.
* Wide markdown tables inside posts should scroll horizontally inside their container rather than overflowing the viewport.
* Private share URLs use `/share/<shareToken>` (matching `PRIVATE_SHARED` blog posts); `shareToken` is never exposed on public `/blog` endpoints.
* When `xychart-beta` category labels collide, `MermaidDiagram` rotates `.bottom-axis .label text` and expands `viewBox` height (and left origin if needed), plus shifts `.bottom-axis .title text` down so neither inline diagrams nor `MediaPreviewModal` previews clip labels.
