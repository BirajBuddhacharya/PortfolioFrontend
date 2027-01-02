# PortfolioFrontend

Frontend for Biraj Buddhacharya's personal portfolio, blog, project showcase, and studio CMS built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, and **TanStack React Query v5**.

## Features

- **Public Portfolio (`src/app/(public)/`)**:
  - Home showcase, About, Projects list & case-study detail pages, Blog list & article pages, Resume, and Contact form (with Cloudflare Turnstile).
  - Rich markdown rendering (`src/components/Prose.tsx`) supporting GFM, syntax-highlighted code blocks with copy button, inline & fenced `katex`/`math` equations (`KatexBlock`), interactive `mermaid` diagrams (`MermaidDiagram`), `metrics`/`stats` grids (`MetricsGrid`), and scroll-spied table of contents (`Toc`).
  - Dynamic Open Graph images (`opengraph-image.tsx`), `robots.ts`, and `sitemap.ts`.
- **Studio CMS (`/studio-7f3c9a`)**:
  - Protected by JWT cookie middleware (`src/middleware.ts`) with automatic token refresh (`src/lib/apiClient.ts`).
  - Dashboard for managing blogs, projects, media gallery, profile, about, resume, inbox messages, analytics/visitor map, and settings.
  - **Studio Markdown Editor** (`PostForm`, `ProjectForm`):
    - **CodeMirror 6 + Vim mode** (`MarkdownEditorClient`) with `jk` escape mapping, `:w` / `Cmd/Ctrl+S` save, inline math highlighting, and drag-and-drop / paste image uploads.
    - **Full-page split live preview & follow cursor**: toggled via the **Live preview** switch in the top sticky bar; widens the editor container (`1080px` → `1760px`) and renders the full editor on the left alongside a sticky live public page view (`PostPublicContent` / `ProjectPublicContent`) on the right including title, metadata, tags, cover image, prose, and author/gallery. Includes a **Follow cursor** toggle (`useFollowCursorPreview`) that keeps the rendered preview scrolled level with your active editor line.
    - **Collapsible "On this page" navigator** (`HeadingExplorer`): outline sidebar can be collapsed (`200px` → `36px`) to maximize horizontal workspace.
    - **Persistent editor preferences** (`src/lib/editorPreferences.ts`): remembers `navigatorOpen`, `livePreview`, and `followCursor` settings in `localStorage` (`studio-editor:preferences`) across blog and project editors.
    - **Local draft recovery & auto-save** (`src/lib/draftStorage.ts`): saves unsaved form state in `localStorage`, clears cached new-item drafts when clicking `+ New blogs` / `+ New blog` / `+ New project`, and debounces backend draft auto-saves for blog posts.
    - **Public preview modal** (`PublicPreviewModal`): **Public preview** button in the top sticky bar opens a full public-layout preview modal with `Toc` without affecting public view counts.

## Tech Stack

- **Framework**: Next.js 15.2, React 19, TypeScript 5
- **Styling & UI**: Tailwind CSS v4 (`src/app/globals.css`), Radix UI / shadcn (`components/components/ui/`), Lucide icons, Sonner toasts, Framer Motion
- **Data Fetching**: Axios (`src/lib/apiClient.ts`) + `@tanstack/react-query` v5
- **Editor & Content**: `@uiw/react-codemirror`, `@replit/codemirror-vim`, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-highlight`, `rehype-slug`, `katex`, `mermaid`

## Getting Started

### Prerequisites

- Node.js 20+
- `pnpm` (recommended, `pnpm-lock.yaml` is checked in)

### Environment Variables

Create `.env` / `.env.local` with:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001   # Backend API base URL
NEXT_GOOGLE_ANALYTICS_ID=                        # Optional GTM / GA ID
```

### Commands

```bash
pnpm install         # install dependencies
pnpm dev             # start development server
pnpm build           # build for production
pnpm start           # start production server
npx tsc --noEmit     # run TypeScript type-checking
pnpm test            # run Vitest in watch mode
pnpm test:unit       # run unit tests once
pnpm test:e2e        # run Playwright E2E + SEO suite (requires pnpm build first)
pnpm test:seo        # run Playwright SEO/AEO SSR checks only
```

## Project Structure

```text
├── .github/workflows/ci.yml    # PR CI: tsc → test:unit → build → test:e2e
├── components/components/ui/   # shadcn/ui primitives (mapped via @/components/*)
├── test/                       # Test suite (not bundled in production)
│   ├── setup.ts                # jest-dom matchers & RTL cleanup
│   ├── render.tsx              # renderWithQueryClient() helper
│   ├── unit/                   # Vitest unit tests
│   └── e2e/                    # Playwright fixtures, pages, utils, and specs (incl. SEO)
├── src/
│   ├── app/
│   │   ├── (public)/           # Public routes (/, /about, /projects, /blog, /contact, /resume)
│   │   ├── studio-7f3c9a/      # Admin studio dashboard & blog/project editors
│   │   └── globals.css         # Tailwind v4 @theme tokens & .prose-spew styles
│   ├── components/
│   │   ├── admin/              # PostForm, ProjectForm, MarkdownEditor, HeadingExplorer, PublicPreviewModal
│   │   ├── layout/             # Navbar & Footer
│   │   ├── sections/           # Home page sections
│   │   └── Prose.tsx           # Markdown pipeline + KaTeX / Mermaid / Metrics renderers
│   ├── lib/                    # apiClient, serverApi, draftStorage, editorPreferences, useEditorHeadingSpy, useFollowCursorPreview, markdown
│   ├── services/               # React Query hooks & API calls
│   ├── types/                  # TypeScript models
│   └── middleware.ts           # Admin route protection
├── vitest.config.mts           # Vitest config (jsdom, excludes test/e2e/)
├── playwright.config.ts        # Playwright config (runs next start)
├── AGENT.md                    # Agent working guide
└── CLAUDE.md                   # Symlink to AGENT.md
```
