export const EDITOR_PREFERENCES_KEY = 'studio-editor:preferences';

export interface EditorPreferences {
  /** Whether the "On this page" outline navigator is expanded (`true`) or collapsed (`false`). */
  navigatorOpen: boolean;
  /** Whether the body editor shows the side-by-side live preview (`true`) or editor only (`false`). */
  splitPreview: boolean;
}

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  navigatorOpen: true,
  splitPreview: false,
};

export function readEditorPreferences(): EditorPreferences {
  if (typeof window === 'undefined') return DEFAULT_EDITOR_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(EDITOR_PREFERENCES_KEY);
    if (!raw) return DEFAULT_EDITOR_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<EditorPreferences>;
    return {
      navigatorOpen:
        typeof parsed.navigatorOpen === 'boolean'
          ? parsed.navigatorOpen
          : DEFAULT_EDITOR_PREFERENCES.navigatorOpen,
      splitPreview:
        typeof parsed.splitPreview === 'boolean'
          ? parsed.splitPreview
          : DEFAULT_EDITOR_PREFERENCES.splitPreview,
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
