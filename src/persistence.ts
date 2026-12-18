export type SavedProgress = {
  balance: number;
  totalWin: number;
  spins: number;
  wins: number;
};

type ProgressStorage = Pick<Storage, "getItem" | "setItem">;
type StorageProvider = () => ProgressStorage;

const SAVE_KEY = "royal-spin-save";
const getBrowserStorage: StorageProvider = () => window.localStorage;

function parseProgress(saved: string | null): Partial<SavedProgress> | null {
  if (!saved) return null;
  try {
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;

    const record = parsed as Record<string, unknown>;
    const progress: Partial<SavedProgress> = {};
    for (const key of ["balance", "totalWin", "spins", "wins"] as const) {
      const value = record[key];
      if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
        progress[key] = value;
      }
    }
    if (progress.wins !== undefined && (progress.spins === undefined || progress.wins > progress.spins)) {
      delete progress.wins;
    }
    return progress;
  } catch {
    return null;
  }
}

// A missing key permits a first save. A failed read may hide an existing save.
export function readProgressForSession(getStorage: StorageProvider = getBrowserStorage) {
  let saved: string | null;
  try {
    saved = getStorage().getItem(SAVE_KEY);
  } catch {
    return { canSave: false, progress: null };
  }
  return { canSave: true, progress: parseProgress(saved) };
}

export function readSavedProgress(
  getStorage: StorageProvider = getBrowserStorage,
): Partial<SavedProgress> | null {
  return readProgressForSession(getStorage).progress;
}

export function writeSavedProgress(
  progress: SavedProgress,
  getStorage: StorageProvider = getBrowserStorage,
): boolean {
  try {
    getStorage().setItem(SAVE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    // Keep the current game in memory if access is denied or the quota is full.
    return false;
  }
}
