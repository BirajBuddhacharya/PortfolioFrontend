export const BLOG_NEW_DRAFT_KEY = 'studio-draft:blog:new';
export const BLOG_NEW_DRAFT_ID_KEY = 'studio-draft:blog:new:id';
export const PROJECT_NEW_DRAFT_KEY = 'studio-draft:project:new';

export const getBlogDraftKey = (postId?: string) =>
  postId ? `studio-draft:blog:edit:${postId}` : BLOG_NEW_DRAFT_KEY;

export const getProjectDraftKey = (projectId?: string) =>
  projectId ? `studio-draft:project:edit:${projectId}` : PROJECT_NEW_DRAFT_KEY;

export function clearNewBlogDraft(): void {
  removeLocalDraft(BLOG_NEW_DRAFT_KEY);
  removeLocalDraft(BLOG_NEW_DRAFT_ID_KEY);
}

export function clearNewProjectDraft(): void {
  removeLocalDraft(PROJECT_NEW_DRAFT_KEY);
}

export function readLocalDraft<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeLocalDraft(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode access errors
  }
}

export function removeLocalDraft(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}
