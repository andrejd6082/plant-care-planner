import { Plant } from '../plants/plant';

const STORAGE_KEY = 'plant-care.today';

export interface SavedList {
  savedAt: string; // ISO time
  plants: Plant[];
}

// Remembers the last "needs water" list, so Today has something to show while
// the server is asleep or the phone has no connection. One small value that is
// always replaced as a whole, so localStorage is enough here.
export function saveList(plants: Plant[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), plants }));
  } catch {
    // Storage is blocked: Today then waits for the server, as before.
  }
}

// Null if nothing was saved, or if no plant needed water then: an old empty
// list would wrongly say that nothing needs water now.
export function loadSavedList(): SavedList | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SavedList | null;
    return saved?.plants.length ? saved : null;
  } catch {
    return null;
  }
}
