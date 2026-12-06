/** Clé localStorage — préférences « mon club » côté client. */
export const FAVORITE_CLUB_KEY = "p1-favorite-club";

/** Événement same-tab pour synchroniser useSyncExternalStore. */
export const FAVORITE_CLUB_EVENT = "p1-favorite-club-change";

export function readFavoriteClubId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FAVORITE_CLUB_KEY);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

export function writeFavoriteClubId(teamId: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (!teamId) window.localStorage.removeItem(FAVORITE_CLUB_KEY);
    else window.localStorage.setItem(FAVORITE_CLUB_KEY, teamId);
    window.dispatchEvent(new Event(FAVORITE_CLUB_EVENT));
  } catch {
    /* ignore quota / private mode */
  }
}

export function subscribeFavoriteClub(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAVORITE_CLUB_KEY || e.key === null) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(FAVORITE_CLUB_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(FAVORITE_CLUB_EVENT, onStoreChange);
  };
}
