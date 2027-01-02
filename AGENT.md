# AGENT.md

Guidance for AI coding agents working in `PortfolioFrontend`.

## Commands

```bash
pnpm dev             # start Next.js dev server
pnpm build           # production build
pnpm start           # serve production build
npx tsc --noEmit     # TypeScript check (also checks test/)
pnpm test            # Vitest watch mode (test/unit/)
pnpm test:unit       # Vitest single run
pnpm test:e2e        # Playwright E2E + SEO suite (expects .next/ build; runs next start)
pnpm test:seo        # Playwright SEO/AEO checks only (test/e2e/specs/seo.spec.ts)
pnpm test:bombadil   # Bombadil headed check via chrome-wrapper.sh (pass --headless in CI; expects server on 127.0.0.1:3000)
```

> Note: `npm run lint` (`next lint`) currently fails with a circular JSON config issue between `eslint-config-next` and ESLint 9 in `.eslintrc.json`; always run `npx tsc --noEmit` to verify changes.

## Testing

All tests, fixtures, and setup live under `test/` (never under `src/`) so test code stays out of the production bundle. CI runs `tsc --noEmit` → `test:unit` → `pnpm build` → `test:e2e` on every PR (`.github/workflows/ci.yml`).

- **Unit & client component tests (`test/unit/`, Vitest + jsdom + RTL)**:
  - Config: `vitest.config.mts` (kept as `.mts` because `tsconfig.json` uses `moduleResolution: "node"`, which breaks on `@vitejs/plugin-react`'s ESM exports; uses Vite's native `resolve.tsconfigPaths: true`).
  - Helpers: `test/setup.ts` (`@testing-library/jest-dom/vitest` + RTL `cleanup()`), `test/render.tsx` (`createTestQueryClient` + `renderWithQueryClient` with `retry: false`, `gcTime: 0`).
  - Use relative imports into `../../src/...` (not `@/src/...`), since `tsconfig.json` only maps `@/components/*` and `@/styles/*`.
  - Do **not** unit-test async Server Components in Vitest/jsdom; test those in Playwright.
- **E2E & SEO tests (`test/e2e/`, Playwright)**:
  - Config: `playwright.config.ts` (`testDir: './test/e2e/specs'`, starts `./node_modules/.bin/next start` and reuses an existing server outside CI). Run `pnpm build` first locally before `pnpm test:e2e`.
  - Layout: `fixtures/test.ts` (injects lightweight page objects), `pages/` (ARIA-based locators and actions; keep assertions in specs), `utils/auth.ts` (unsigned test JWT + cookie/route constants re-exported from `src/lib/`), `specs/public/`, `specs/studio/`, and `specs/seo.spec.ts`.
  - `page.route()` only intercepts browser requests, not SSR `fetch()` calls in `src/lib/serverApi.ts` (which returns `null` cleanly when `API_BASE_URL` / `NEXT_PUBLIC_API_BASE_URL` is unset or unreachable).
  - `test/e2e/specs/public/navigation.spec.ts` currently ignores offline/no-backend resource errors and the pre-existing `upgrade-insecure-requests` report-only CSP warning in `next.config.ts:29` (`shortcut:` comment).
  - Run `pnpm test:seo` for SSR SEO/AEO checks (`/`, `/about`, `/projects`, `/blog`, `/resume`, `/contact`, dynamic sitemap entries if live, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/playground` `X-Robots-Tag: noindex`). Note that the SSR stat `aria-label` check matches leaf spans only (`([^<]*)`) to avoid false positives on `ScrollReveal` word spans in `/resume`.
- **Property-based UI tests (`test/bombadil/`, `@antithesishq/bombadil`)**:
  - Has its own `test/bombadil/tsconfig.json` (`moduleResolution: "bundler"`, excluded from root `tsconfig.json`). Typecheck with `npx tsc -p test/bombadil/tsconfig.json --noEmit`.
  - Top-level exports in `test/bombadil/portfolio.spec.ts` must only be properties (`Formula`) and action generators (`ActionGenerator`). `publicActions` blocks `/studio-7f3c9a`, `/share/`, `/playground`, `/cv/download`, and `Send message` clicks.

## Feature Map

`docs/feature-map/` is the verification map for user-facing behavior.

When adding a new UI feature or component:

1. Update the matching file in `docs/feature-map/` (or add a new feature file and list it in `docs/feature-map/README.md`).
2. Follow the **Feature entry contract** in `docs/feature-map/README.md` (`Sub-features`, `How to get to it (user POV)`, `Driving it with Playwright MCP`, and `Gotchas`).
3. Inform the user in your final reply which feature-map file was updated or added (or state why no update was needed if the change has no user-facing surface).

## Architecture

### Routing

- **Public App Router** (`src/app/(public)/`):
  - `/` (`page.tsx`) — home page assembled from `src/components/sections/home/`
  - `/about`, `/projects`, `/projects/[slug]`, `/blog`, `/blog/[slug]`, `/contact`, `/resume`
  - `/opengraph-image.tsx` routes for dynamic OG images, plus `src/app/robots.ts` and `src/app/sitemap.ts`
- **Admin Studio** (`src/app/studio-7f3c9a/`):
  - `/studio-7f3c9a/login` — admin authentication (Cloudflare Turnstile + JWT cookies)
  - `/studio-7f3c9a/(dashboard)/` — dashboard home, `blogs`, `projects`, `gallery`, `about`, `profile`, `resume`, `inbox`, `analytics`, `settings`
  - `/studio-7f3c9a/blogs/new`, `/studio-7f3c9a/blogs/[slug]/edit`
  - `/studio-7f3c9a/projects/new`, `/studio-7f3c9a/projects/[slug]/edit`
  - Guarded by `src/middleware.ts` (`TOKEN_COOKIE` / `REFRESH_COOKIE` checked via `src/lib/authToken.ts`) and marked `X-Robots-Tag: noindex, nofollow` in `next.config.ts`.
- **Pages Router** (`src/pages/api/tags.ts`): legacy Next.js API route if needed.

### Data & HTTP Layer

- **Client HTTP** (`src/lib/apiClient.ts`): `api` is the single Axios client for authenticated/client requests.
  - Reads `NEXT_PUBLIC_API_BASE_URL`.
  - Attaches `Authorization: Bearer <token>` and handles automatic refresh on `401` using refresh cookies, redirecting to `/studio-7f3c9a/login` on auth failure.
  - Fires `sonner` error toasts via `apiErrorMessage(error)` in the response interceptor; components should not render duplicate API error banners.
- **Server Fetching** (`src/lib/serverApi.ts`): used by server components / metadata / OG image routes.
- **Endpoints & Query Keys**: `src/lib/apiUrls.ts` and `src/lib/queryKeys.ts`.
- **State**: TanStack React Query v5 (`src/providers/QueryProvider.tsx`, 60s stale time, 1 retry) + domain hooks in `src/services/*.ts`.

### Studio Markdown Editor (`src/components/admin/`)

Both **Blogs** (`PostForm.tsx`) and **Projects** (`ProjectForm.tsx`) share the same studio editor architecture:

- **Form Pages**: `src/app/studio-7f3c9a/blogs/{new,[slug]/edit}/page.tsx` and `src/app/studio-7f3c9a/projects/{new,[slug]/edit}/page.tsx` render `<PostForm>` / `<ProjectForm>` directly (while keeping `max-w-[1080px]` on skeleton/not-found wrappers).
- **Full-Page Split Live Preview (`PostForm.tsx`, `ProjectForm.tsx`, `PublicPreviewModal.tsx`)**:
  - Top sticky bar includes a **Live preview** `Switch` (`@/components/components/ui/switch`).
  - Off (`livePreview = false`): `<main>` uses `max-w-[1080px]` and shows the single-column editor (outline navigator, title/excerpt/properties, and `<MarkdownEditor>`).
  - On (`livePreview = true`): `<main>` widens to `max-w-[1760px]` (reducing outer horizontal margins) and displays a two-column split (`lg:grid-cols-2`) with the full editor on the left and a sticky, scrollable **Live public view** panel on the right (`lg:sticky lg:top-[81px] lg:h-[calc(100vh-105px)]`).
  - The right pane renders `PostPublicContent` / `ProjectPublicContent` (`compact` mode with `trackSourceLines`, using `useDeferredValue`) from `PublicPreviewModal.tsx` — mirroring the full public page view (headings, metadata/date/read time or year/summary/live/repo links, cover image, `Prose`, tags, author/gallery) without triggering public view-count analytics.
  - **Follow Cursor (`src/lib/useFollowCursorPreview.ts`)**: enabled via the `Follow cursor` switch in the `Live public view` header bar. `MarkdownEditorClient.tsx` emits `{ line, lineCount, clientY }` via `onCursorChange`, and `Prose` stamps `data-source-line` / `data-source-end-line` onto HAST elements so the right preview pane scrolls to keep the active markdown line horizontally aligned with the editor cursor (re-syncing via `MutationObserver` after `useDeferredValue` commits).
- **Collapsible Outline Navigator (`HeadingExplorer.tsx` + `src/lib/useEditorHeadingSpy.ts`)**:
  - `HeadingExplorer` displays an **On this page** outline parsed via `parseHeadings(content)`.
  - Clicking the collapse/expand toggle (`PanelLeftClose` / `PanelLeftOpen`) collapses the left column (`200px` or `190px` → `36px`), giving more horizontal room to the editor and live public preview. In split mode, the navigator shows at `xl:` (`1280px+`) so `1024px` split view stays uncramped.
  - `useEditorHeadingSpy` tracks heading positions in CodeMirror via `getOffsetTops`, jumps the editor selection via `editorRef.current.select(...)`, and when `livePreview` is enabled also scrolls the right-hand `previewRef` container to the selected heading `#slug`.
- **Public Preview Modal (`PublicPreviewModal.tsx`)**:
  - Triggered by the **Public preview** button in the top sticky bar of `PostForm` and `ProjectForm`.
  - `PostPublicPreviewDialog` and `ProjectPublicPreviewDialog` open a full-width (`1400px`) modal rendering `PostPublicContent` / `ProjectPublicContent` with `showToc` enabled (`Toc` scroll-spy).
  - When `publicPreviewOpen` is true, the background split `Live public view` pane suppresses rendering `PostPublicContent` / `ProjectPublicContent` so heading `#slug` IDs remain unique for `Toc`.
- **CodeMirror Editor (`MarkdownEditorClient.tsx`, wrapped via dynamic import in `MarkdownEditor.tsx`)**:
  - CodeMirror 6 with `@replit/codemirror-vim` (`jk` mapped to `<Esc>` in insert mode, `:w` and `Mod-s` submit the form), inline math `$...$`/`$$...$$` syntax decorations, and drag-and-drop / clipboard paste image uploads via `useUploadImage`.
- **`localStorage` Persistence**:
  - **Drafts** (`src/lib/draftStorage.ts`): keys `studio-draft:blog:new`, `studio-draft:blog:new:id`, `studio-draft:blog:edit:<id>`, `studio-draft:project:new`, `studio-draft:project:edit:<id>`. Clicking `+ New blogs` / `+ New blog` or `+ New project` calls `clearNewBlogDraft()` / `clearNewProjectDraft()` to clear any previous new-item cache while preserving refresh persistence once inside `/new`. `PostForm` also debounces backend draft auto-save (1500ms).
  - **Editor UI Preferences** (`src/lib/editorPreferences.ts`): key `studio-editor:preferences` stores `{ navigatorOpen: boolean, livePreview: boolean, followCursor: boolean }` (defaults `{ navigatorOpen: true, livePreview: false, followCursor: true }`, with read fallback for legacy `splitPreview`). Read inside `useEffect` on mount to prevent SSR hydration mismatches, and updated on user toggle via `writeEditorPreferences`.

### Public Markdown Rendering (`src/components/Prose.tsx`)

- Uses `react-markdown` with `remark-gfm`, `remark-math`, `rehype-slug`, `rehype-katex`, and `rehype-highlight`.
- Custom fenced code blocks:
  - ```` ```mermaid ```` → `MermaidDiagram.tsx` (dark-themed interactive diagrams + hover metadata via `mermaidChartHover.ts`)
  - ```` ```katex ```` / ```` ```math ```` → `KatexBlock.tsx` (KaTeX display block with source/equation toggle and error surfacing)
  - ```` ```metrics ```` / ```` ```stats ```` → `MetricsGrid.tsx`
- All `.prose-spew` styles live in `src/app/globals.css`.

### Path Aliases & Styling

- `@/` maps to the **repo root** (`tsconfig.json` and `next.config.ts`):
  - `@/components/components/ui/...` → shadcn/ui primitives under `components/components/ui/`
  - `@/components/lib/utils` → `components/lib/utils.ts`
- **Tailwind CSS v4** via `@theme` blocks in `src/app/globals.css` (no `tailwind.config.*`).
- Dark theme palette: `#09090B` background, `#0C0C0F` / `#131317` surfaces, `#FF6B6B` coral accent, `#EDEDEF` primary text; fonts `Space Grotesk`, `JetBrains Mono`, `Sora`.
- **Date pickers**: Always use the shadcn `Calendar` (`@/components/components/ui/calendar`) inside `Popover` (`@/components/components/ui/popover`) with `date-fns` formatting. Never use native `<input type="date">`.
- **UI verification**: Always pair accessibility snapshots with a screenshot and a DOM overflow check (`scrollWidth <= clientWidth` on dialogs, cards, and tables) when verifying layout changes in Playwright. Put `min-w-0` on flex/grid children that wrap `<code>` or `<pre>` inside `DialogContent` (which uses CSS `grid`).
