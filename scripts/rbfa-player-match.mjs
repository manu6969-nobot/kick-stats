/**
 * Matching joueur RBFA ↔ kick-stats (noms proches, typos).
 * Partagé par extract / remap / add-missing-players.
 */

export function normalizeName(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, "et")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(
      /\b(a|r|res|resc|rus|rlc|rjr|es|fc|us|ass|sp|athl|un|st|andre)\b/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

export function scoreName(a, b) {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 100;
  if (na.includes(nb) || nb.includes(na)) return 80;
  const ta = new Set(na.split(" ").filter((w) => w.length > 2));
  const tb = new Set(nb.split(" ").filter((w) => w.length > 2));
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  const union = new Set([...ta, ...tb]).size || 1;
  return Math.round((100 * inter) / union);
}

/** Distance d’édition (Levenshtein), bornée. */
export function editDistance(a, b, max = 2) {
  const s = String(a || "");
  const t = String(b || "");
  if (s === t) return 0;
  if (!s || !t) return Math.max(s.length, t.length);
  if (Math.abs(s.length - t.length) > max) return max + 1;
  const prev = new Array(t.length + 1);
  const cur = new Array(t.length + 1);
  for (let j = 0; j <= t.length; j++) prev[j] = j;
  for (let i = 1; i <= s.length; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= t.length; j++) prev[j] = cur[j];
  }
  return prev[t.length];
}

/** Vrai si deux noms de famille sont la même personne (typo 1 lettre, accents…). */
export function lastNamesMatch(a, b) {
  const na = normalizeName(a).replace(/\s+/g, "");
  const nb = normalizeName(b).replace(/\s+/g, "");
  if (!na || !nb) return false;
  if (na === nb) return true;
  const minLen = Math.min(na.length, nb.length);
  if (minLen < 4) return false;
  return editDistance(na, nb, 1) <= 1;
}

export function firstNamesCompatible(a, b) {
  const fa = normalizeName(a);
  const fb = normalizeName(b);
  if (!fa || !fb) return true;
  if (fa === fb) return true;
  if (fa.startsWith(fb.slice(0, 3)) || fb.startsWith(fa.slice(0, 3))) return true;
  if (fa.slice(0, 2) === fb.slice(0, 2)) return true;
  return scoreName(fa, fb) >= 50;
}

/**
 * Résout un joueur dans un club. Tolère typos de nom (Lommel/Lhommel).
 */
export function findPlayerId(players, teamId, firstName, lastName) {
  const fn = normalizeName(firstName);
  const ln = normalizeName(lastName);
  if (!ln) return undefined;
  const pool = players.filter((p) => p.teamId === teamId);

  for (const p of pool) {
    const pfn = normalizeName(p.firstName);
    const pln = normalizeName(p.lastName);
    if (
      lastNamesMatch(pln, ln) &&
      fn &&
      pfn &&
      (pfn.startsWith(fn.slice(0, 3)) || fn.startsWith(pfn.slice(0, 3)))
    ) {
      return p.id;
    }
  }

  let best = null;
  let bestScore = 0;
  for (const p of pool) {
    const s = scoreName(
      `${p.firstName} ${p.lastName}`,
      `${firstName} ${lastName}`
    );
    // Bonus si nom de famille quasi identique
    const boosted = lastNamesMatch(p.lastName, lastName)
      ? Math.max(s, 75)
      : s;
    if (boosted > bestScore) {
      bestScore = boosted;
      best = p;
    }
  }
  if (bestScore >= 70 && best) {
    if (
      lastNamesMatch(best.lastName, lastName) &&
      firstNamesCompatible(best.firstName, firstName)
    ) {
      return best.id;
    }
    if (bestScore >= 70) return best.id;
  }

  if (ln.length >= 3) {
    const sameLast = pool.filter((p) => lastNamesMatch(p.lastName, ln));
    if (sameLast.length === 1) {
      const pfn = normalizeName(sameLast[0].firstName);
      if (!fn || !pfn) return sameLast[0].id;
      if (firstNamesCompatible(pfn, fn)) return sameLast[0].id;
    }
  }
  return undefined;
}
