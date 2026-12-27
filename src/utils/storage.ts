import { AppStateData, DEFAULT_SETTINGS, DEFAULT_TAGS } from '../types/scanner';
import { createSeedData } from './scannerLogic';

const STORAGE_KEY = 'doc_scanner_pwa_state_v1';

export function loadAppState(): AppStateData {
  if (typeof window === 'undefined') return createSeedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<AppStateData>;
    const seed = createSeedData();
    const mergedSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
      headerFooter: {
        ...DEFAULT_SETTINGS.headerFooter,
        ...(parsed.settings?.headerFooter || {}),
        margins: {
          ...DEFAULT_SETTINGS.headerFooter.margins,
          ...(parsed.settings?.headerFooter?.margins || {}),
        },
      },
    };
    return {
      folders: Array.isArray(parsed.folders) ? parsed.folders : seed.folders,
      documents: Array.isArray(parsed.documents) ? parsed.documents : seed.documents,
      tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : [...DEFAULT_TAGS],
      settings: mergedSettings,
      signatures: Array.isArray(parsed.signatures) ? parsed.signatures : [],
      viewMode: parsed.viewMode || 'list',
      sortBy: parsed.sortBy || 'date_desc',
      userEmail: typeof parsed.userEmail === 'string' ? parsed.userEmail : null,
    };
  } catch {
    return createSeedData();
  }
}

export function saveAppState(state: AppStateData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportBackupJson(state: AppStateData): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `doc-scanner-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
