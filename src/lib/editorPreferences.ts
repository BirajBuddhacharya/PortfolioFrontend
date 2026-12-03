export const EDITOR_PREFERENCES_KEY = 'studio-editor:preferences';

export interface EditorPreferences {
  /** Whether the "On this page" outline navigator is expanded (`true`) or collapsed (`false`). */
  navigatorOpen: boolean;
  /** Whether the top "Live preview" split-screen public view is enabled (`true`) or editor-only (`false`). */
  livePreview: boolean;
  /** Whether the split-screen preview follows the editor cursor line (`true`) or scrolls independently (`false`). */
  followCursor: boolean;
}

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  navigatorOpen: true,
  livePreview: false,
  followCursor: true,
};

export function readEditorPreferences(): EditorPreferences {
  if (typeof window === 'undefined') return DEFAULT_EDITOR_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(EDITOR_PREFERENCES_KEY);
    if (!raw) return DEFAULT_EDITOR_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<EditorPreferences> & {
      splitPreview?: boolean;
    };
    const live =
      typeof parsed.livePreview === 'boolean'
        ? parsed.livePreview
        : typeof parsed.splitPreview === 'boolean'
          ? parsed.splitPreview
          : DEFAULT_EDITOR_PREFERENCES.livePreview;

    return {
      navigatorOpen:
        typeof parsed.navigatorOpen === 'boolean'
          ? parsed.navigatorOpen
          : DEFAULT_EDITOR_PREFERENCES.navigatorOpen,
      livePreview: live,
      followCursor:
        typeof parsed.followCursor === 'boolean'
          ? parsed.followCursor
          : DEFAULT_EDITOR_PREFERENCES.followCursor,
    };
  } catch {
    return DEFAULT_EDITOR_PREFERENCES;
  }
}

export function writeEditorPreferences(
  patch: Partial<EditorPreferences>,
): EditorPreferences {
  const next: EditorPreferences = {
    ...readEditorPreferences(),
    ...patch,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(EDITOR_PREFERENCES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode access errors
    }
  }
  return next;
}
