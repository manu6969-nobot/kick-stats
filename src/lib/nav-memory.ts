/** Marqué au retour arrière, lu par le calendrier et la restauration du scroll. */
export let returningBack = false;

export function markReturningBack() {
  returningBack = true;
}

export function clearReturningBack() {
  returningBack = false;
}

export function scrollStorageKey(pathname: string, search: string) {
  return `kick-scroll:${pathname}${search}`;
}
