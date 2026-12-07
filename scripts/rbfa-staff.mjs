/**
 * Détecte le staff RBFA (entraîneurs, délégués…) pour ne pas
 * les compter comme joueurs dans les temps forts / stats.
 */

function normPart(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function personKey(firstName, lastName) {
  return `${normPart(firstName)}|${normPart(lastName)}`;
}

function collectSheetKeys(detail, sections) {
  const keys = new Set();
  for (const section of sections) {
    for (const row of detail?.[section] || []) {
      for (const side of ["home", "away"]) {
        const p = row[side];
        if (!p || (!p.firstName && !p.lastName)) continue;
        keys.add(personKey(p.firstName, p.lastName));
      }
    }
  }
  return keys;
}

/** Clés prénom|nom des joueurs (onze + banc). */
export function playerSheetKeys(detail) {
  return collectSheetKeys(detail, ["lineup", "substitutes"]);
}

/** Clés prénom|nom du staff (T1, délégué, soigneur…). */
export function staffSheetKeys(detail) {
  return collectSheetKeys(detail, ["staffLineup"]);
}

/**
 * Vrai si la personne est staff sur ce match et n’apparaît pas
 * dans la feuille de match joueurs.
 */
export function isStaffOnlyEvent(detail, firstName, lastName) {
  const key = personKey(firstName, lastName);
  if (!key || key === "|") return false;
  const staff = staffSheetKeys(detail);
  if (!staff.has(key)) return false;
  const players = playerSheetKeys(detail);
  return !players.has(key);
}
