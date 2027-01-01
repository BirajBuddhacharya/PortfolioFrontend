import "server-only";

import { cookies } from "next/headers";
import type { Project } from "../types/project";
import type { BlogPost } from "../types/blog";
import type { Tag } from "../types/tag";
import type { Profile } from "../types/profile";
import type { ResumeGrouped } from "../types/resume";
import type { ContactLink } from "../types/contact";
import { ApiUrls } from "./apiUrls";
import { TOKEN_COOKIE, isTokenExpired } from "./authToken";

/**
 * Server-side data access for public pages.
 *
 * Deliberately uses `fetch` rather than `src/lib/apiClient.ts` — that axios
 * instance is browser-only (it reads the auth cookie and hard-redirects to
 * /studio-7f3c9a/login on 401), none of which can run during a server render.
 *
 * `API_BASE_URL` lets deployments point server renders at an internal address
 * while the browser keeps using the public one.
 */
const BASE =
  process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

const ADMIN_ROUTE_PREFIX = "/studio-7f3c9a";

/** How long a public page may serve cached backend data, in seconds. */
export const REVALIDATE = 60;

type Envelope<T> = { data: T; message?: string };
type Paginated<T> = { result: T[]; total: number };

async function get<T>(
  path: string,
  options?: { noStore?: boolean },
): Promise<T | null> {
  if (!BASE) return null;
  try {
    const res = await fetch(
      `${BASE}${path}`,
      options?.noStore
        ? { cache: "no-store" }
        : { next: { revalidate: REVALIDATE } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as Envelope<T>;
    return json.data ?? null;
  } catch {
    // Backend unreachable — let the page render its empty state rather than
    // failing the whole request.
    return null;
  }
}

/**
 * Verifies the admin bearer token server-side against `AUTH_ME` without caching.
 * JWT expiry alone is insufficient because logout bumps `tokenVersion` on the backend.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  if (!BASE) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE)?.value;
  if (!token || isTokenExpired(token)) return false;

  try {
    const res = await fetch(`${BASE}${ApiUrls.AUTH_ME}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function buildAdminEditHref(
  kind: "blog" | "project",
  slug: string,
): string {
  const section = kind === "blog" ? "blogs" : "projects";
  return `${ADMIN_ROUTE_PREFIX}/${section}/${encodeURIComponent(slug)}/edit`;
}

const list = async <T>(path: string): Promise<T[]> =>
  (await get<Paginated<T>>(path))?.result ?? [];

export const getProjects = () => list<Project>(ApiUrls.PUBLIC_PROJECTS_LIST);
export const getProjectsByTagSlug = (slug: string) =>
  list<Project>(
    `${ApiUrls.PUBLIC_PROJECTS_LIST}?tagSlug=${encodeURIComponent(slug)}`,
  );
export const getProject = (id: string) =>
  get<Project>(ApiUrls.PUBLIC_PROJECTS_LIST + `/${id}`);

export const getBlogs = () => list<BlogPost>(ApiUrls.PUBLIC_BLOG_POSTS);
export const getBlogsByTagSlug = (slug: string) =>
  list<BlogPost>(
    `${ApiUrls.PUBLIC_BLOG_POSTS}?tagSlug=${encodeURIComponent(slug)}`,
  );
export const getBlog = (slug: string) =>
  get<BlogPost>(ApiUrls.PUBLIC_BLOG_POST_DETAIL.replace(":slug", slug));
export const getSharedBlog = (token: string) =>
  get<BlogPost>(
    ApiUrls.PUBLIC_BLOG_POST_SHARE.replace(":token", encodeURIComponent(token)),
    { noStore: true },
  );
export const getBlogTags = async () =>
  (await get<Tag[]>(ApiUrls.PUBLIC_TAGS)) ?? [];
export const getTagBySlug = (slug: string) =>
  get<Tag>(ApiUrls.PUBLIC_TAG_DETAIL.replace(":slug", encodeURIComponent(slug)));

export const getProfile = () => get<Profile>("/profile");
export const getResume = () => get<ResumeGrouped>("/resume");
export const getContactLinks = async () =>
  (await get<ContactLink[]>("/contact/links")) ?? [];
