# AGENT.md

Guidance for AI coding agents working in `PortfolioFrontend`.

## Commands

```bash
pnpm dev             # start Next.js dev server
pnpm build           # production build
pnpm start           # serve production build
npx tsc --noEmit     # TypeScript check (no test runner is configured)
```

> Note: `npm run lint` (`next lint`) currently fails with a circular JSON config issue between `eslint-config-next` and ESLint 9 in `.eslintrc.json`; always run `npx tsc --noEmit` to verify changes.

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
- **Split-Screen Live Preview (`MarkdownSplitBody.tsx`)**:
  - Replaces separate Write/Preview tabs with a **Split preview** `Switch` (`@/components/components/ui/switch`).
  - Off (`splitPreview = false`): `<main>` uses `max-w-[1080px]` and shows only the CodeMirror editor.
  - On (`splitPreview = true`): `<main>` widens to `max-w-[1680px]` (reducing outer horizontal margins) and displays a two-column layout (`md:grid-cols-2`) with `<MarkdownEditor>` on the left and a sticky, scrollable `<Prose>` live preview on the right (using `useDeferredValue` so typing stays responsive).
- **Collapsible Outline Navigator (`HeadingExplorer.tsx` + `src/lib/useEditorHeadingSpy.ts`)**:
  - `HeadingExplorer` displays an **On this page** outline parsed via `parseHeadings(content)`.
  - Clicking the collapse/expand toggle (`PanelLeftClose` / `PanelLeftOpen`) collapses the left column from `200px` to `36px`, giving more horizontal room to the editor and split preview.
  - `useEditorHeadingSpy` tracks heading positions in CodeMirror via `getOffsetTops`, jumps the editor selection via `editorRef.current.select(...)`, and when `splitPreview` is enabled also scrolls the right-hand `previewRef` container to the selected heading.
- **Public Preview Modal (`PublicPreviewModal.tsx`)**:
  - Triggered by the **Public preview** button in the top sticky bar of `PostForm` and `ProjectForm` (accessible regardless of scroll position or split-preview state).
  - `PostPublicPreviewDialog` and `ProjectPublicPreviewDialog` render the full public layout (`Toc`, title, metadata, cover image, `Prose`, tags, author/gallery) without triggering public view-count analytics.
  - Passes `suppressPreview={publicPreviewOpen}` to `MarkdownSplitBody` so the background split pane unmounts `<Prose>` while the modal is open, preventing duplicate heading `#slug` IDs for `Toc`.
- **CodeMirror Editor (`MarkdownEditorClient.tsx`, wrapped via dynamic import in `MarkdownEditor.tsx`)**:
  - CodeMirror 6 with `@replit/codemirror-vim` (`jk` mapped to `<Esc>` in insert mode, `:w` and `Mod-s` submit the form), inline math `$...$`/`$$...$$` syntax decorations, and drag-and-drop / clipboard paste image uploads via `useUploadImage`.
- **`localStorage` Persistence**:
  - **Drafts** (`src/lib/draftStorage.ts`): keys `studio-draft:blog:new`, `studio-draft:blog:new:id`, `studio-draft:blog:edit:<id>`, `studio-draft:project:new`, `studio-draft:project:edit:<id>`. `PostForm` also debounces backend draft auto-save (1500ms).
  - **Editor UI Preferences** (`src/lib/editorPreferences.ts`): key `studio-editor:preferences` stores `{ navigatorOpen: boolean, splitPreview: boolean }` (defaults `{ navigatorOpen: true, splitPreview: false }`). Read inside `useEffect` on mount to prevent SSR hydration mismatches, and updated on user toggle via `writeEditorPreferences`.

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
