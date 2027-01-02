# Public projects

The projects section displays published portfolio work in a responsive grid with tag-based filtering and opens dedicated project detail pages containing markdown write-ups, a table of contents, and live or repository links.

## Sub-features

* `projects-grid`: Lists projects on `/projects` across responsive columns (1 on mobile, 2 on `sm`, 3 on `lg`).
* `projects-filter`: Filters visible projects by tag pill buttons, starting with `All`.
* `projects-empty`: Shows `No projects yet` when there are no projects, or `no projects with this tag yet` when a selected tag returns zero matches.
* `project-detail`: Renders full project metadata, cover/gallery media, `Prose` markdown content, desktop `Toc`, and Vim reading motions on `/projects/[slug]`.
* `reader-vim-motions`: Supports `j`/`k` smooth scroll, `gg`/`G` top/bottom jumps, `Space+e` TOC focus toggle (`lg+` with headings), and `/` top-right regex smartcase search bar (`Enter` blurs into `n`/`Shift+N` match cycling, `Esc` clears) on `/projects/[slug]`.
* `project-external-links`: Links to `Live site` and `GitHub` when configured on the project.

## How to get to it (user POV)

* Choose `Projects` in the navbar or footer.
* Click a featured project card on `/` to jump directly to `/projects/[slug]`.
* Navigate directly to `/projects` or `/projects/<slug>`.

## Driving it with Playwright MCP

Preconditions: App is reachable at `http://127.0.0.1:3000` with at least one published project that has tags and markdown headings.

* Open listing: `browser_navigate` to `http://127.0.0.1:3000/projects` and `browser_snapshot` → Tag filter buttons (`All` plus project tags) and project cards appear.
* Filter by tag: Click a non-`All` tag button via `browser_click` → Button reports `aria-pressed="true"` and grid updates to matching projects (or shows `no projects with this tag yet`).
* Reset filter: Click button `All` via `browser_click` → `All` reports `aria-pressed="true"` and full project list returns.
* Open detail: Click a project card link via `browser_click`, then `browser_snapshot` → URL matches `/projects/<slug>`, markdown content renders, and back link returns to `/projects`.
* External links: Inspect links named `Live site` and `GitHub` via `browser_snapshot` → Present with valid `href` targets when configured on that project.
* Desktop TOC: At desktop width (`>= 1024px`), click a heading link in the table of contents → Viewport scrolls to the matching `#slug` heading.
* Vim motions and search: On `/projects/<slug>`, press `j`/`k` and `gg`/`G` to scroll, `Space` then `e` (`>= 1024px`) to focus the `Toc` sidebar (`j`/`k` move focus ring, `Enter` jumps and returns to article), and `/` to open the top-right `Search article` bar (type regex smartcase query, press `Enter` to blur into `n`/`Shift+N` cycling, `Escape` clears).

## Gotchas

* The `Toc` sidebar on project detail pages is hidden below `lg` (`1024px`); `Space+e` is ignored when `Toc` is hidden or a project has no headings.
* Regex search scopes to project title and `Prose` body (skipping meta, summary, external links, tags, and gallery).
* Tag pills only render when `initialProjects.length > 0` and tags finish loading; during loading, skeleton pills are shown.
* On `/projects`, clicking a tag triggers a query fetch and briefly dims the active button (`opacity: 0.6`).
