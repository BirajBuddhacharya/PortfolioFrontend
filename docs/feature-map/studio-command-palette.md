# Studio command palette

The Studio command palette is a keyboard-first dialog mounted across authenticated `/studio-7f3c9a/*` routes (excluding `/studio-7f3c9a/login`). It lets admins jump between Studio pages, search blogs and projects remotely, trigger quick actions (create post/project, view site, sign out), and switch the Studio theme.

## Sub-features

* `palette-open`: Opens from the top-bar `Open command menu` button (dashboard routes) or toggles with `Cmd+K` / `Ctrl+K` on any non-login Studio route, and closes with `Esc`.
* `palette-nav`: Lists and filters all Studio navigation items (`Dashboard`, `Projects`, `Blogs`, `Profile`, `Resume`, `Gallery`, `Analytics`, `Inbox` with unread badge when greater than zero, and `Settings`).
* `palette-remote-search`: Debounces non-empty queries (300ms) and fetches up to 5 matching `Blogs` and 5 matching `Projects` with status metadata; selecting a result opens `/studio-7f3c9a/blogs/<slug>/edit` or `/studio-7f3c9a/projects/<slug>/edit`.
* `palette-actions`: Provides `New blog post` (clears saved new-blog draft and opens `/studio-7f3c9a/blogs/new`), `New project` (clears saved new-project draft and opens `/studio-7f3c9a/projects/new`), `View site` (`/`), and `Sign out` (clears session and redirects to `/studio-7f3c9a/login`).
* `palette-theme`: Switches Studio theme via `Dark theme`, `Light theme`, or `System theme`.
* `palette-keyboard`: Supports `ArrowDown` / `ArrowUp` (wrapping), `Enter` to run the active option, and hover-to-highlight inside the `Commands` listbox.
* `palette-states`: Shows `Searching blogs & projects...` during debounce or fetch and `No commands found.` when no static or remote items match.

## How to get to it (user POV)

* Click the `Open command menu` (`Search...`) button in the Studio dashboard top bar.
* Press `Cmd+K` (macOS) or `Ctrl+K` (Windows/Linux) on any `/studio-7f3c9a/*` route except `/studio-7f3c9a/login`, including content editor routes.

## Driving it with Playwright MCP

Preconditions: Signed into Studio with a disposable admin session and a reachable backend API. Seed at least one blog post and one project with distinct searchable titles.

* Open via button: On `/studio-7f3c9a`, click button `Open command menu` via `browser_click` and `browser_snapshot` → Dialog `Command menu` opens with focused combobox `Search pages, blogs, projects, or commands...` and groups `Navigation`, `Actions`, and `Theme`.
* Toggle via shortcut: Press `Escape` to close, then run `browser_press_key` with `Control+k` (or `Meta+k` on macOS) → Dialog reopens with an empty query and the first option selected.
* Navigate via keyboard: Press `ArrowDown` and verify `aria-selected="true"` moves to `Projects`, then press `Enter` → Dialog closes and URL updates to `/studio-7f3c9a/projects`.
* Search blogs and projects: Reopen palette and `browser_type` a unique title fragment → `Searching blogs & projects...` appears briefly, then `Blogs` and/or `Projects` sections display up to 5 matches with status labels; selecting one opens `/studio-7f3c9a/blogs/<slug>/edit` or `/studio-7f3c9a/projects/<slug>/edit`.
* Verify empty state: Type a non-matching query such as `zzzz-no-match` and wait past 300ms → Displays `No commands found.`.
* Switch theme: Reopen palette, filter for `Light theme`, and press `Enter` → Dialog closes and Studio switches to light theme (restore preferred theme afterward).
* Check login exclusion: In a signed-out context on `/studio-7f3c9a/login`, press `Control+k` (`Meta+k`) → Command palette does not open.

## Gotchas

* The command palette is mounted outside the dashboard layout so `Cmd+K` / `Ctrl+K` also works on nested Studio routes without the top bar, but the `Open command menu` button only appears in the dashboard shell top bar.
* Remote `Blogs` and `Projects` searches only run when the trimmed query is non-empty and after a 300ms debounce.
* Running `New blog post` or `New project` from the palette clears any unsaved local new-post or new-project draft before navigating.
* Reopening the palette always clears the previous query and resets active selection to the first item.
