# Studio auth and shell

Studio (`/studio-7f3c9a`) is the authenticated admin workspace. Middleware redirects unauthenticated visitors to login, and the dashboard shell provides persistent sidebar navigation, an unread inbox badge, theme switching, and sign out.

## Sub-features

* `auth-guard`: Redirects requests under `/studio-7f3c9a/*` (except `/login`) to `/studio-7f3c9a/login` when both access and refresh cookies are missing or expired.
* `auth-login`: Signs in with email and password on `/studio-7f3c9a/login` and redirects to `/studio-7f3c9a`.
* `auth-google-handoff`: Accepts `?token=` (and optional `?refreshToken=`) query parameters on `/studio-7f3c9a/login`, stores cookies, strips the query string, and redirects to `/studio-7f3c9a`.
* `shell-nav`: Navigates between `Dashboard`, `Projects`, `Blogs`, `Profile`, `Resume`, `Gallery`, `Analytics`, `Inbox`, and `Settings`.
* `shell-unread-badge`: Shows the count of unread inbox messages beside the `Inbox` nav link when greater than zero.
* `shell-theme`: Switches Studio color theme (`Dark`, `Light`, `System`) via the `Theme preference` menu.
* `shell-sign-out`: Clears auth session via `sign out` and returns to `/studio-7f3c9a/login`.

## How to get to it (user POV)

* Open `/studio-7f3c9a` (redirects to `/studio-7f3c9a/login` if signed out).
* Open `/studio-7f3c9a/login` directly and submit credentials or complete Google sign-in.
* Use the sidebar navigation links, `back to site`, or `sign out` once signed in.

## Driving it with Playwright MCP

Preconditions: App is reachable at `http://127.0.0.1:3000` with a reachable backend API and disposable admin credentials.

* Verify auth guard: In a signed-out context, `browser_navigate` to `http://127.0.0.1:3000/studio-7f3c9a` and `browser_snapshot` → Redirects to `/studio-7f3c9a/login` showing `Admin sign in`, `Email`, and `Password`.
* Sign in: Fill `Email` and `Password` fields and submit → Redirects to `/studio-7f3c9a` and renders the Studio sidebar with `Dashboard`, `Projects`, `Blogs`, `Profile`, `Resume`, `Gallery`, `Analytics`, `Inbox`, and `Settings`.
* Switch sidebar route: Click link `Blogs` via `browser_click` → URL updates to `/studio-7f3c9a/blogs` and `Blogs` highlights as active.
* Check unread badge: Inspect the `Inbox` link via `browser_snapshot` → Displays numeric badge matching unread message count when at least one message is unread.
* Toggle theme: Click `Theme preference` and select `Light` (then restore preferred theme) → Studio surfaces update without contrast breakage.
* Sign out: Click button `sign out` via `browser_click` → Redirects to `/studio-7f3c9a/login`; navigating back to `/studio-7f3c9a` redirects to login again.

## Gotchas

* All `/studio-7f3c9a/*` routes are marked `noindex, nofollow` by config; do not expect them in `sitemap.xml`.
* A valid `refresh` cookie lets the dashboard shell load even if the access token expired; the Axios client refreshes the access token on the first API call.
* The sidebar collapses into a slide-over drawer below `lg` (`1024px`).
