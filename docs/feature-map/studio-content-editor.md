# Studio content editor

Studio manages blog posts and projects from searchable, filterable list pages and a shared CodeMirror 6 Markdown editor with Vim bindings, split live preview, cursor tracking, collapsible outline navigation, public preview modal, autosave, and private share links.

## Sub-features

* `content-lists`: Searches (`Search posts…` / `Search projects…`), filters by status, paginates, and deletes items with confirmation (`Delete this post?` / `Delete this project?`).
* `content-new-draft`: Clears any previous new-item `localStorage` draft when clicking `+ New blog` or `+ New project`, while preserving refresh persistence inside `/new`.
* `editor-split-preview`: Toggles the `Live preview` switch (`aria-label="Live preview"`) to widen the editor into a two-column split with the live public view.
* `editor-follow-cursor`: Toggles `Follow cursor` inside the live preview header to sync preview scroll with the active editor line.
* `editor-outline`: Navigates headings in the `On this page` sidebar and collapses/expands it (`Collapse on this page outline` / `Expand on this page outline`).
* `editor-public-modal`: Opens the full-width public preview dialog and closes it via `Close public preview`.
* `editor-vim-shortcuts`: Supports `jk` → `<Esc>` in insert mode, `Mod-s` and `:w` to save, and `:wq` / `:x` to save and exit to the list page.
* `editor-autosave-and-share`: Debounces draft autosave on blog posts and copies `/share/<token>` via `Copy private share link`.

## How to get to it (user POV)

* Open `Blogs` (`/studio-7f3c9a/blogs`) or `Projects` (`/studio-7f3c9a/projects`) from the Studio sidebar.
* Click `+ New blog` or `+ New project` to create a new entry.
* Click an existing row to open `/studio-7f3c9a/blogs/[slug]/edit` or `/studio-7f3c9a/projects/[slug]/edit`.

## Driving it with Playwright MCP

Preconditions: Signed into Studio with a disposable admin session. Use a newly created draft (and delete it during cleanup) so seeded content stays untouched.

* Search and filter list: `browser_navigate` to `http://127.0.0.1:3000/studio-7f3c9a/blogs`, type into `Search posts…`, and wait `>= 400ms` (debounce) → Matching rows display or `No matching posts` appears.
* Open new editor: Click link `+ New blog` via `browser_click` → URL updates to `/studio-7f3c9a/blogs/new`, `Untitled` title input and editor are ready.
* Toggle split preview: Click switch `Live preview` via `browser_click` and `browser_snapshot` → Layout switches to two columns showing the `Live public view` pane and `Follow cursor` switch.
* Collapse/expand outline: At `>= 1280px`, click button `Collapse on this page outline`, then `Expand on this page outline` → Outline column toggles between collapsed and expanded states.
* Public preview modal: Click the public preview button, `browser_snapshot`, then click `Close public preview` → Modal opens with rendered post content and closes cleanly.
* Save and verify persistence: Enter title and markdown body, click `Create` (or press `Mod-s` / `:w`), then reload or reopen from `/studio-7f3c9a/blogs` → Saved title and content persist.
* Copy share link: On an edit page with a `shareToken`, click button `Copy private share link` → Toast `Share link copied` appears.
* Clean up test item: Return to `/studio-7f3c9a/blogs`, trigger delete on the test item, confirm `Delete this post?` → Item is removed from the list.

## Gotchas

* List search inputs are debounced by `400ms`; wait before asserting filtered results.
* In split `Live preview` mode, the `On this page` outline only shows at `xl` (`>= 1280px`).
* When the public preview modal is open, the background split preview suppresses rendering to avoid duplicate heading `#slug` IDs for `Toc`.
* Editor UI preferences (`navigatorOpen`, `livePreview`, `followCursor`) persist in `localStorage` under `studio-editor:preferences` and are hydrated inside `useEffect`.
* Entering a new blog or project via direct URL does not clear `studio-draft:blog:new` / `studio-draft:project:new`; only clicking `+ New blog` / `+ New project` clears it.
