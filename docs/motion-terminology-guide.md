# Motion & UI Terminology Cheat Sheet

Lessons and terminology corrections collected from the public portfolio redesign (`feat/public-redesign-v2`). Use these exact terms in future UI/motion prompts to avoid ambiguity and extra iteration rounds.

## 1. Terms Mixed Up (and What to Say Instead)

| Loose wording | Exact term | Why the distinction matters |
| --- | --- | --- |
| **"sticky section"** | **Pinned section** (`GSAP pin: true` + `pinSpacing`) | CSS `position: sticky` only sticks inside its parent's natural height — it does not reserve extra scroll distance for an animation. `Colophon` clipped mid-wipe (`DalloTec` / `Freela`) until switched to GSAP `pin: true`. |
| **"scroll skip"** | **One-shot scroll snap / auto-advance** (or *section takeover*) | "Skip" sounds like jumping past a section. What was wanted is smoothly gliding `CTASection` into dead center on threshold crossing. Related risk: *scroll hijacking* — always cancel on `wheel` / `touchstart` / `keydown` so it doesn't fight trackpad momentum. |
| **"curved top edge"** vs **"only the corners"** | **SVG arch/dome divider** vs **`border-radius` / `clip-path: inset(... round ...)`** | A dome curves continuously edge-to-edge; rounded corners keep the top edge flat. Trap: animating `scaleX` on a rounded box squishes circular corners into ovals — **`clip-path: inset(... round ...)`** keeps them circular. |
| **"appear animation"** | **Mount entrance** vs **scroll-triggered reveal** vs **scrubbed animation** | Name which trigger you want (`on mount`, `once when in view`, or `tied 1:1 to scroll`). Mixing these caused `BlogPreview` rows to appear before the heading. |
| **"wipe down to up"** | **Mask rise** (`overflow: hidden` + `y: 100% → 0`) vs **Wipe reveal** (`clip-path: inset(...)`) | A *mask rise* lifts text up from behind a baseline; a *wipe* sweeps a clip edge across the element (e.g., left-to-right on `WipeReveal` and `Colophon`). |
| **"arrow moves right to left"** | **Dual-arrow swap / loop** (left-to-right travel) | Both arrows travel **left → right**: the trailing arrow exits right while a leading arrow enters from the left, nudging the label right. |
| **"button"** (for `view résumé` / `get in touch`) | **Text link / editorial link** (`SquiggleLink`) | Saying "button" implies a filled/outlined pill (`ArrowCtaButton`) rather than an underlined editorial text link. |
| **"little accent title"** / **"changing stuff"** | **Eyebrow / kicker / overline** (and **rotating role label**) | Standard UI term for the small uppercase mono label above a heading (`PRODUCT ENGINEER`, `01 / selected work`). |
| **"line" / "top border" / "bottom line"** | **Hairline rule** (or **scroll-drawn rule** when animated via `scaleX`) | Distinguishes a structural `1px` `border-t`/`border-b` from a decorative drawn divider. |
| **"wiggle / vibrate"** | **Success pop / spring overshoot** vs **micro-shake** | Horizontal shaking usually reads as an *error*; a subtle rotational **jiggle / spring pop** reads celebratory. Also note color semantics: **emerald green + checkmark circle** universally reads as *payment/bank success* — using your own brand accent (`coral`) keeps the interaction native to the site. |
| **"hard color" / "color transform"** | **Surface contrast** vs **background tone interpolation** | Morphing hue across a curved edge (red → black) often looks muddy mid-transition. A clean **elevation step** (`--bg` vs `--surface` vs `--tone-elevated`) usually looks sharper. |
| **"de-emphasize other cards"** | **Sibling dimming** / **spotlight hover** | Strong on interactive feeds (`/blog` featured ↔ archive), fatiguing on static read-only info (Education/Facts) where dimming rows makes them look disabled. |

## 2. Core Scroll & Layout Rules

- **Layered sheet stack / curtain overlap (`pinSpacing` + negative margin):**
  To hold a pinned section underneath while the next sheet slides *over* it (`Next chapters` over `Colophon`), extend the pin's `end` by `+ window.innerHeight` and pull the next sheet up with `motion-safe:lg:-mt-[100svh]`.
- **Recession / depth scaling:**
  When gently shrinking/fading a covered sheet (`scale: 0.95, opacity: 0.45, y: -18`), animate an **inner wrapper** (`data-sheet-inner`) so the outer `sticky`/pinned anchor box never shifts.
- **`refreshPriority` ordering:**
  When stacking multiple GSAP pins on one page, keep all pinned sections at default `refreshPriority: 0` (DOM order), and put post-pin scrubbed triggers and `[data-tone]` watchers at `refreshPriority: -1` + `invalidateOnRefresh: true`.
- **Trigger threshold alignment:**
  If a heading uses `margin: '0px 0px -30% 0px'` (`WipeReveal`) while content below uses `start: 'top 88%'` (`ScrollReveal`), content will pop in before the heading. Keep sibling elements on matching thresholds.
- **Tailwind v4 `translate` vs `transform`:**
  `translate-x-*` compiles to the standalone CSS `translate` property, not `transform`. Use `transition-[translate,transform,opacity]` or elements will snap instead of animating.
- **Toast vs inline errors:**
  When removing inline form errors above a submit button, route captcha, rate-limit, and API errors through `toast.error(...)` so failures are never silently dropped.
- **Preloader scope:**
  Decide explicitly between **once per session** (`sessionStorage`) vs **every full page load/refresh** (always keeping `prefers-reduced-motion: reduce` respected and client-side `TransitionLink` navigation preloader-free).

## 3. Animation Concepts to Explore Next

- **Shared-element transitions (`layoutId` / View Transitions API):** Morph a clicked project card cover image straight into its detail page hero.
- **FLIP layout animations (`GSAP Flip`):** Smoothly glide remaining cards into new grid slots when filtering tags on `/projects` instead of abruptly remounting.
- **Spring physics (`type: 'spring'`, `stiffness`, `damping`):** Livelier tactile feel on morphing buttons and hover arrows than cubic-bezier curves alone.
- **Smooth-scroll layer (`Lenis` + `ScrollTrigger` sync):** Unified scroll inertia across pinned sections without fighting CSS `html { scroll-behavior: smooth; }`.
- **True SVG path morphing:** Morphing the paper-plane `<path>` directly into the checkmark `<path>` instead of using separate `pathLength` stroke drawing.
- **Copy naming bonus:** `"Colophon"` traditionally refers to print/site credits (fonts, stack, author); `"At a glance"` or `"Profile"` is more literal for `based in / focus / currently / open to`.
