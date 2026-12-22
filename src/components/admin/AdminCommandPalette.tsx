"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CornerDownLeft,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderPlus,
  Images,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/components/ui/dialog";
import { cn } from "@/components/lib/utils";
import {
  clearNewBlogDraft,
  clearNewProjectDraft,
} from "../../lib/draftStorage";
import { useAdminInbox, useAdminPosts } from "../../services/adminService";
import { useAdminLogout } from "../../services/authService";
import { useProjects } from "../../services/projectsService";
import { ACCENT, BORDER, MUTED, TEXT, mono } from "./adminUi";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: "/studio-7f3c9a", label: "Dashboard", icon: LayoutDashboard },
  { href: "/studio-7f3c9a/projects", label: "Projects", icon: FolderKanban },
  { href: "/studio-7f3c9a/blogs", label: "Blogs", icon: FileText },
  { href: "/studio-7f3c9a/profile", label: "Profile", icon: User },
  { href: "/studio-7f3c9a/resume", label: "Resume", icon: Briefcase },
  { href: "/studio-7f3c9a/gallery", label: "Gallery", icon: Images },
  { href: "/studio-7f3c9a/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/studio-7f3c9a/inbox", label: "Inbox", icon: Mail },
  { href: "/studio-7f3c9a/api-keys", label: "API Keys", icon: KeyRound },
  { href: "/studio-7f3c9a/settings", label: "Settings", icon: Settings },
];

const OPEN_EVENT = "admin-command-palette:open";

export function openAdminCommandPalette() {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export function AdminCommandTrigger() {
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(
      typeof navigator !== "undefined" &&
        /mac|iphone|ipad|ipod/i.test(navigator.platform),
    );
  }, []);

  return (
    <button
      type="button"
      onClick={openAdminCommandPalette}
      aria-label="Open command menu"
      className="inline-flex h-8 items-center gap-2 rounded-[10px] border border-border bg-transparent px-2.5 sm:px-3 text-[12px] transition-colors duration-150 hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
      style={{ fontFamily: mono, color: MUTED }}
    >
      <Search className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">Search...</span>
      <kbd
        className="hidden sm:inline-flex items-center rounded-[5px] border px-1.5 py-[1px] text-[10px] leading-none"
        style={{ borderColor: BORDER, color: MUTED }}
      >
        {isMac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}

type CommandGroup = "Navigation" | "Blogs" | "Projects" | "Actions" | "Theme";

type CommandItem = {
  id: string;
  group: CommandGroup;
  label: string;
  keywords?: string;
  icon: LucideIcon;
  badge?: number;
  meta?: string;
  danger?: boolean;
  onSelect: () => void;
};

const GROUP_ORDER: CommandGroup[] = [
  "Navigation",
  "Blogs",
  "Projects",
  "Actions",
  "Theme",
];

const SEARCH_DEBOUNCE_MS = 300;
const REMOTE_RESULT_LIMIT = 5;

export function AdminCommandPalette() {
  const pathname = usePathname();
  if (pathname?.startsWith("/studio-7f3c9a/login")) return null;
  return <AdminCommandPaletteDialog />;
}

function AdminCommandPaletteDialog() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const logout = useAdminLogout();
  const { data: inboxMsgs = [] } = useAdminInbox();
  const unread = inboxMsgs.filter((m) => !m.read).length;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onOpen = () => setOpen(true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setDebouncedQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !trimmed) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(
      () => setDebouncedQuery(trimmed),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [query, open]);

  const shouldSearchRemote = open && debouncedQuery.length > 0;
  const { data: blogData, isFetching: blogsFetching } = useAdminPosts({
    search: debouncedQuery,
    size: REMOTE_RESULT_LIMIT,
    enabled: shouldSearchRemote,
  });
  const { data: projectData, isFetching: projectsFetching } = useProjects({
    search: debouncedQuery,
    size: REMOTE_RESULT_LIMIT,
    enabled: shouldSearchRemote,
  });
  const isWaitingDebounce =
    open && query.trim().length > 0 && query.trim() !== debouncedQuery;
  const isSearchingRemote =
    isWaitingDebounce || (shouldSearchRemote && (blogsFetching || projectsFetching));

  const items = useMemo<CommandItem[]>(() => {
    const navCommands: CommandItem[] = ADMIN_NAV_ITEMS.map((item) => ({
      id: `nav:${item.href}`,
      group: "Navigation",
      label: item.label,
      keywords: item.href,
      icon: item.icon,
      badge: item.href === "/studio-7f3c9a/inbox" && unread > 0 ? unread : undefined,
      onSelect: () => router.push(item.href),
    }));

    const actionCommands: CommandItem[] = [
      {
        id: "action:new-blog",
        group: "Actions",
        label: "New blog post",
        keywords: "create write post article draft",
        icon: FilePlus2,
        onSelect: () => {
          clearNewBlogDraft();
          router.push("/studio-7f3c9a/blogs/new");
        },
      },
      {
        id: "action:new-project",
        group: "Actions",
        label: "New project",
        keywords: "create add portfolio work",
        icon: FolderPlus,
        onSelect: () => {
          clearNewProjectDraft();
          router.push("/studio-7f3c9a/projects/new");
        },
      },
      {
        id: "action:view-site",
        group: "Actions",
        label: "View site",
        keywords: "home public preview portfolio",
        icon: ArrowUpRight,
        onSelect: () => router.push("/"),
      },
      {
        id: "action:sign-out",
        group: "Actions",
        label: "Sign out",
        keywords: "logout exit auth",
        icon: LogOut,
        danger: true,
        onSelect: async () => {
          await logout();
          router.replace("/studio-7f3c9a/login");
          router.refresh();
        },
      },
    ];

    const themeCommands: CommandItem[] = [
      {
        id: "theme:dark",
        group: "Theme",
        label: "Dark theme",
        keywords: "appearance color mode night",
        icon: Moon,
        onSelect: () => setTheme("dark"),
      },
      {
        id: "theme:light",
        group: "Theme",
        label: "Light theme",
        keywords: "appearance color mode day",
        icon: Sun,
        onSelect: () => setTheme("light"),
      },
      {
        id: "theme:system",
        group: "Theme",
        label: "System theme",
        keywords: "appearance color mode auto",
        icon: Monitor,
        onSelect: () => setTheme("system"),
      },
    ];

    return [...navCommands, ...actionCommands, ...themeCommands];
  }, [unread, router, logout, setTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const staticMatches = q
      ? items.filter((item) => {
          const haystack = `${item.label} ${item.group} ${item.keywords ?? ""}`.toLowerCase();
          return haystack.includes(q);
        })
      : items;

    if (!shouldSearchRemote) return staticMatches;

    const blogMatches: CommandItem[] = (blogData?.result ?? []).map((post) => ({
      id: `blog:${post.id}`,
      group: "Blogs",
      label: post.title,
      icon: FileText,
      meta: post.status,
      onSelect: () => router.push(`/studio-7f3c9a/blogs/${post.slug}/edit`),
    }));

    const projectMatches: CommandItem[] = (projectData?.result ?? []).map(
      (project) => ({
        id: `project:${project.id}`,
        group: "Projects",
        label: project.title,
        icon: FolderKanban,
        meta: project.status,
        onSelect: () =>
          router.push(`/studio-7f3c9a/projects/${project.slug}/edit`),
      }),
    );

    return [...staticMatches, ...blogMatches, ...projectMatches];
  }, [items, query, shouldSearchRemote, blogData, projectData, router]);

  const grouped = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: filtered.filter((item) => item.group === group),
      })).filter((section) => section.items.length > 0),
    [filtered],
  );

  const orderedItems = useMemo(
    () => grouped.flatMap((section) => section.items),
    [grouped],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    setActiveIndex((prev) => (prev >= orderedItems.length ? 0 : prev));
  }, [orderedItems.length]);

  useEffect(() => {
    if (!open || orderedItems.length === 0) return;
    const activeId = orderedItems[activeIndex]?.id;
    if (!activeId) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-command-id="${activeId}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, orderedItems, open]);

  const runItem = (item: CommandItem) => {
    setOpen(false);
    item.onSelect();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (orderedItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % orderedItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + orderedItems.length) % orderedItems.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const active = orderedItems[activeIndex];
      if (active) runItem(active);
    }
  };

  const activeItem = orderedItems[activeIndex];

  return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="gap-0 overflow-hidden rounded-[14px] border border-[var(--border-color)] bg-[var(--surface)] p-0 shadow-2xl sm:max-w-[680px]"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
        >
          <DialogTitle className="sr-only">Command menu</DialogTitle>
          <DialogDescription className="sr-only">
            Search admin pages, actions, and theme preferences.
          </DialogDescription>

          <div
            className="flex items-center gap-2.5 border-b px-4 py-3"
            style={{ borderColor: BORDER }}
          >
            <Search
              className="h-4 w-4 shrink-0"
              style={{ color: MUTED }}
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Search pages, blogs, projects, or commands..."
              role="combobox"
              aria-expanded={open}
              aria-controls="admin-command-list"
              aria-activedescendant={
                activeItem ? `admin-command-${activeItem.id}` : undefined
              }
              aria-autocomplete="list"
              className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--faint)]"
              style={{ fontFamily: mono, color: TEXT }}
            />
            <kbd
              className="shrink-0 rounded-[5px] border px-1.5 py-[2px] text-[10px] leading-none"
              style={{ fontFamily: mono, borderColor: BORDER, color: MUTED }}
            >
              Esc
            </kbd>
          </div>

          <div
            id="admin-command-list"
            ref={listRef}
            role="listbox"
            aria-label="Commands"
            className="max-h-[440px] overflow-y-auto p-2"
          >
            {isSearchingRemote && (
              <div
                className="flex items-center gap-2 px-2.5 py-2 text-[11.5px]"
                style={{ fontFamily: mono, color: MUTED }}
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Searching blogs &amp; projects...</span>
              </div>
            )}
            {grouped.length === 0 ? (
              !isSearchingRemote && (
                <div
                  className="py-10 text-center text-[12.5px]"
                  style={{ fontFamily: mono, color: MUTED }}
                >
                  No commands found.
                </div>
              )
            ) : (
              grouped.map((section) => (
                <div key={section.group} className="mb-2 last:mb-0">
                  <div
                    className="px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em]"
                    style={{ fontFamily: mono, color: MUTED }}
                  >
                    {section.group}
                  </div>
                  {section.items.map((item) => {
                    const flatIndex = orderedItems.indexOf(item);
                    const isActive = flatIndex === activeIndex;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        id={`admin-command-${item.id}`}
                        data-command-id={item.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => runItem(item)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13px] transition-colors duration-100",
                          isActive
                            ? "bg-[var(--hover-bg)] text-[var(--text)]"
                            : "text-[var(--subtle)]",
                          item.danger && isActive && "text-destructive",
                        )}
                        style={{ fontFamily: mono }}
                      >
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{
                            color:
                              isActive && !item.danger ? ACCENT : undefined,
                          }}
                          aria-hidden="true"
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.meta && (
                          <span
                            className="shrink-0 text-[10px] uppercase tracking-[0.06em] opacity-70"
                            style={{ color: MUTED }}
                          >
                            {item.meta}
                          </span>
                        )}
                        {item.badge !== undefined && (
                          <Badge className="px-[7px] py-[2px] text-[9.5px] font-normal text-[var(--accent-coral-fg)]">
                            {item.badge}
                          </Badge>
                        )}
                        {isActive && (
                          <CornerDownLeft
                            className="h-3.5 w-3.5 shrink-0 opacity-60"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
  );
}
