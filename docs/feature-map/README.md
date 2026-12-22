PortfolioFrontend verification map. This directory is the maintained source for verifying the user-facing behavior of PortfolioFrontend (`main`). Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

* Run the app locally with `pnpm dev` (default `http://127.0.0.1:3000`) or `pnpm build && pnpm start` against a reachable backend configured in `NEXT_PUBLIC_API_BASE_URL`.
* For contact form verification without live captcha challenges, set `NEXT_PUBLIC_IGNORE_TURNSTILE=true` in the verification environment.
* For Studio routes (`/studio-7f3c9a/*`), use a disposable test admin session (`admin_token` / `admin_refresh_token` cookies) obtained through `/studio-7f3c9a/login`.
* Seed or identify at least one active project, one published blog post with headings and markdown content, one draft blog post with a `shareToken`, and one unread inbox message before running full coverage.
* Do not run destructive mutations (delete post, project, gallery item, or inbox message) against production data.

## Driving conventions

* Start every recipe from the baseline state unless its `Preconditions:` line says otherwise.
* Prefer ARIA roles, accessible names, labels, and route URLs over CSS classes or DOM position.
* Run browser actions through Playwright MCP (`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_fill_form`, `browser_type`, `browser_press_key`, `browser_take_screenshot`).
* Restore seeded data after any mutation. Keep proof screenshots and snapshots until the verification report is finalized.
* Never verify Studio features by modifying cookies directly unless the recipe explicitly tests middleware gating or expiry.

## Proof and skip reporting

* Capture the user action and the resulting state, not only the final screen.
* UI proof includes an accessibility snapshot (`browser_snapshot`) and a screenshot (`browser_take_screenshot`) with the route URL and visible app identity.
* Mutation proof includes a reload or second read-only view (for example, navigating to the public route or reopening the editor) confirming the persisted value.
* Record the feature ID and entry point used with every artifact.
* Report an unreachable path (for example, missing backend API, Turnstile enabled, or unseeded share token) with the attempted step and the unmet precondition.
* Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order:

* `Sub-features` lists short IDs with one line for each behavior.
* `How to get to it (user POV)` lists every user entry point.
* `Driving it with Playwright MCP` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
* `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

* **[Public navigation and home](public-navigation-and-home.md)** covers the home sections, desktop and mobile navbar, footer, theme switcher, and 404 route.
* **[Public projects](public-projects.md)** covers the projects directory, tag filtering, empty states, and project detail view.
* **[Public blog and private share](public-blog-and-share.md)** covers the blog index, post detail with TOC and rich markdown, and `/share/[token]` with copy and PDF export.
* **[Public about, resume, and contact](public-about-resume-contact.md)** covers the about page, resume view and PDF download, and contact form validation and submission.
* **[Studio auth and shell](studio-auth-and-shell.md)** covers login, Google OAuth token handoff, middleware protection, sidebar navigation, unread badge, theme toggle, and sign out.
* **[Studio command palette](studio-command-palette.md)** covers the `Cmd+K` / `Ctrl+K` command menu, top-bar trigger, debounced blog/project search, quick actions, theme switching, and keyboard navigation.
* **[Studio content editor](studio-content-editor.md)** covers blog and project lists, draft clearing, split live preview, follow cursor, outline navigation, public preview modal, Vim shortcuts, and share link copy.
* **[Studio management](studio-management.md)** covers profile, resume, gallery uploads, analytics filtering, inbox triage, and settings.
