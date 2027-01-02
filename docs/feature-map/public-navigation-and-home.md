# Public navigation and home

The public landing page and global chrome let visitors browse the portfolio sections, navigate between top-level pages on desktop and mobile viewports, switch color theme, and land cleanly on a custom 404 screen for unknown routes.

## Sub-features

* `home-sections`: Renders hero, ticker, stats, featured projects, experience, skills, blog preview, and CTA sections on `/`.
* `cta-snap-lock`: Snaps the CTA section to center and expands its rounded background sheet to fill the viewport when scrolled downward past `top 52%`, temporarily locking scroll input (`wheel`, `touchmove`, scroll keys) during the animation and a brief settle hold so users cannot scroll straight to the footer.
* `nav-desktop`: Navigates via the floating pill navbar links (`Home`, `About`, `Projects`, `Blog`, `Résumé`, and the `Contact Me` CTA). On `/contact`, the `Contact Me` button switches from coral to the neutral active nav pill style (desktop and mobile).
* `nav-scroll-hide`: Hides the navbar when scrolling down past `96px` and restores it on upward scroll.
* `nav-mobile`: Opens and closes the mobile drawer below `sm` breakpoint and dismisses it after selecting a link.
* `footer-links`: Renders the scaled-up Lumen stipple-peak footer with brand lockup, tagline, social links, `Pages`/`Explore`/`Elsewhere` (or `Direct` fallback) navigation columns, bottom copyright bar, and scroll/pointer parallax wordmark tucked lightly behind the foreground peak crest.
* `theme-toggle`: Switches between `Dark`, `Light`, and `System` via the theme preference menu.
* `not-found`: Renders the custom 404 view for unknown public routes.

## How to get to it (user POV)

* Open `/` in a browser.
* Click the avatar link (`Home`), `About`, `Projects`, `Blog`, `Résumé`, or `Contact Me` in the floating navbar.
* Open the mobile hamburger menu on narrow viewports and tap a link.
* Use the `Pages` or `Elsewhere` links in the footer.
* Open the `Theme preference` menu button (when rendered) and choose `Dark`, `Light`, or `System`.
* Navigate to an unmatched path such as `/does-not-exist`.

## Driving it with Playwright MCP

Preconditions: App is reachable at `http://127.0.0.1:3000` with profile, resume, projects, and blog data available from the backend API.

* Load home: `browser_navigate` to `http://127.0.0.1:3000/` and `browser_snapshot` → Hero, ticker, stats, featured projects (up to 3 active), experience, skills, blog preview (up to 3 posts), and CTA sections are visible with no error boundary.
* Desktop nav: Click link `Projects` via `browser_click`, then `browser_snapshot` → URL updates to `/projects` and the active nav item reflects the current route. Click `Contact Me` → URL updates to `/contact` and the `Contact Me` nav button switches from coral to the neutral active pill (`aria-current="page"`).
* Return home: Click link with accessible name `Home` via `browser_click` → URL updates to `/`.
* Mobile drawer: Resize to `390x844` with `browser_resize`, click the navbar menu button via `browser_click`, click `Blog` → Drawer opens, navigates to `/blog`, and closes automatically.
* Footer links: Scroll to footer and inspect with `browser_snapshot` → `Pages` links point to `/about`, `/projects`, `/blog`, `/resume`, and `/contact`; `Explore` links point to `/projects`, `/blog`, and `/resume`; copyright and footer note sit in the bottom bar below the stipple peak.
* CTA snap and scroll lock: Scroll down on `/` until the CTA section top crosses `52%` of the viewport → Section snaps smoothly to viewport top, the background `clip-path` expands to `inset(0px 0% 0px 0% round 0px)`, and wheel/scroll input is blocked during the ~`1.12s` animation and settle hold before unlocking to scroll to the footer. Scrolling back above `top 52%` resets the trigger.
* Switch theme: Click button `Theme preference` (`aria-haspopup="menu"`), then click menuitemradio `Light` (or `Dark` / `System`) → Theme menu closes and `aria-checked="true"` tracks the chosen option on reopen.
* 404 route: `browser_navigate` to `http://127.0.0.1:3000/does-not-exist` and `browser_snapshot` → Custom 404 view is displayed instead of a framework crash.

## Gotchas

* The navbar CTA label defaults to `Contact Me` but can be overridden by `profile.ctaLabel`.
* Navbar hides on downward scroll past `96px`; wait or scroll up before clicking links after scrolling down the page.
* Home page uses `revalidate = 60`; recently edited backend content may take up to 60 seconds to appear unless rebuilt or revalidated.
* `ThemeToggle` defaults to `system` before client mount, so avoid asserting the icon or checked state immediately before hydration finishes.
* CTA snap and scroll lock are disabled under `prefers-reduced-motion: reduce`; the section renders at full width without locking scroll.
* Footer stipple peak parallax (scroll + pointer drift) is disabled under `prefers-reduced-motion: reduce`; all footer layers remain visible and stationary.
