import type { LiveMatchResult, Match, MatchEvent, PlayerSeasonStats } from "@/data/types";

/** Entrée « vide » laissée par un ancien Effacer — on l’ignore. */
export function isEmptyLiveResult(live?: LiveMatchResult | null): boolean {
  if (!live) return true;
  // Remis : entrée volontaire, même sans score
  if (live.status === "postponed") return false;
  if (live.status === "scheduled" && live.homeScore == null && live.awayScore == null) {
    return (live.events?.length ?? 0) === 0;
  }
  return false;
}

export function applyLiveResult(base: Match, live?: LiveMatchResult): Match {
  if (!live || isEmptyLiveResult(live)) return base;

  // Anciennes saisies admin : score présent mais statut resté « programmé »
  let status = live.status;
  if (
    status === "scheduled" &&
    live.homeScore != null &&
    live.awayScore != null
  ) {
    status = "finished";
  }

  return {
    ...base,
    status,
    homeScore: live.homeScore ?? undefined,
    awayScore: live.awayScore ?? undefined,
    events: live.events ?? [],
    officials: live.officials?.length ? live.officials : base.officials,
    appearances: live.appearances?.length ? live.appearances : base.appearances,
  };
}

export function summarizeCards(events: MatchEvent[]) {
  let yellowShown = 0;
  let redDirect = 0;
  let redFromSecondYellow = 0;

  const sorted = [...events].sort((a, b) => a.minute - b.minute);
  for (const ev of sorted) {
    if (ev.type === "yellow") yellowShown += 1;
    else if (ev.type === "second_yellow") {
      yellowShown += 1;
      redFromSecondYellow += 1;
    } else if (ev.type === "red") {
      redDirect += 1;
    }
  }

  return {
    yellowCards: yellowShown,
    redCards: redDirect + redFromSecondYellow,
    redDirect,
    redFromSecondYellow,
  };
}

/**
 * Si on ajoute un jaune à un joueur qui en a déjà un (sans expulsion),
 * conversion automatique en second_yellow (2 jaunes = rouge).
 */
export function normalizeCardEvent(
  events: MatchEvent[],
  incoming: MatchEvent
): MatchEvent {
  if (incoming.type !== "yellow" || !incoming.playerId) return incoming;

  const priorYellows = events.filter(
    (e) =>
      e.playerId === incoming.playerId &&
      (e.type === "yellow" || e.type === "second_yellow")
  ).length;
  const alreadySentOff = events.some(
    (e) =>
      e.playerId === incoming.playerId &&
      (e.type === "red" || e.type === "second_yellow")
  );

  if (priorYellows >= 1 && !alreadySentOff) {
    return {
      ...incoming,
      type: "second_yellow",
      detail: incoming.detail ?? "2e carton jaune = rouge",
    };
  }
  return incoming;
}

/** But inscrit sur penalty (détail RBFA « penalty » / « pénal »). */
export function isScoredPenaltyDetail(detail: string | undefined) {
  const text = detail?.toLowerCase() ?? "";
  return text.includes("penalty") || text.includes("pénal");
}

export function scoreFromGoals(
  events: MatchEvent[],
  homeTeamId: string,
  awayTeamId: string
) {
  let home = 0;
  let away = 0;
  for (const ev of events) {
    if (ev.type === "goal") {
      if (ev.teamId === homeTeamId) home += 1;
      else if (ev.teamId === awayTeamId) away += 1;
    } else if (ev.type === "own_goal") {
      if (ev.teamId === homeTeamId) away += 1;
      else if (ev.teamId === awayTeamId) home += 1;
    }
  }
  return { homeScore: home, awayScore: away };
}

export function computePlayerStatsFromMatches(
  allMatches: Match[]
): PlayerSeasonStats[] {
  const map = new Map<string, PlayerSeasonStats>();

  const ensure = (playerId: string) => {
    let row = map.get(playerId);
    if (!row) {
      row = {
        playerId,
        appearances: 0,
        starts: 0,
        subsIn: 0,
        subsOut: 0,
        goals: 0,
        penalties: 0,
        assists: 0,
        yellowCards: 0,
        secondYellows: 0,
        redCards: 0,
        minutes: 0,
      };
      map.set(playerId, row);
    }
    return row;
  };

  for (const match of allMatches) {
    if (match.status !== "finished" && match.status !== "live") continue;

    if (match.appearances?.length) {
      for (const a of match.appearances) {
        if (!a.playerId) continue;
        const row = ensure(a.playerId);
        row.appearances += 1;
        row.minutes += Math.max(0, a.minutes || 0);
        if (a.started) row.starts += 1;
      }
    } else {
      // Fallback sans compositions : tout joueur cité dans les temps forts = 90′
      const involved = new Set<string>();
      for (const ev of match.events) {
        if (ev.playerId) involved.add(ev.playerId);
        if (ev.assistId) involved.add(ev.assistId);
      }
      for (const pid of involved) {
        const row = ensure(pid);
        row.appearances += 1;
        row.minutes += 90;
      }
    }

    for (const ev of match.events) {
      if (ev.type === "goal" && ev.playerId) {
        const row = ensure(ev.playerId);
        row.goals += 1;
        if (isScoredPenaltyDetail(ev.detail)) row.penalties += 1;
      }
      if (ev.assistId) ensure(ev.assistId).assists += 1;
      if (ev.type === "sub_in" && ev.playerId) ensure(ev.playerId).subsIn += 1;
      if (ev.type === "sub_out" && ev.playerId) ensure(ev.playerId).subsOut += 1;
      if (ev.type === "yellow" && ev.playerId) ensure(ev.playerId).yellowCards += 1;
      if (ev.type === "second_yellow" && ev.playerId) {
        const row = ensure(ev.playerId);
        row.yellowCards += 1;
        row.secondYellows += 1;
        row.redCards += 1;
      }
      if (ev.type === "red" && ev.playerId) ensure(ev.playerId).redCards += 1;
    }
  }

  for (const row of map.values()) {
    if (row.goals > 0 && row.minutes > 0) {
      row.minutesPerGoal = Math.round(row.minutes / row.goals);
    }
  }

  return [...map.values()];
}

/** Buts d’un joueur avec minute + match (pour fiche / timing). */
export function listPlayerGoals(playerId: string, allMatches: Match[]) {
  const out: {
    matchId: string;
    date: string;
    minute: number;
    detail?: string;
  }[] = [];
  for (const match of allMatches) {
    if (match.status !== "finished" && match.status !== "live") continue;
    for (const ev of match.events) {
      if (ev.type === "goal" && ev.playerId === playerId) {
        out.push({
          matchId: match.id,
          date: match.date,
          minute: Number(ev.minute) || 0,
          detail: ev.detail,
        });
      }
    }
  }
  return out.sort(
    (a, b) => a.date.localeCompare(b.date) || a.minute - b.minute
  );
}

/** Temps de jeu match par match (compositions RBFA, sinon fallback événements). */
export function listPlayerAppearances(playerId: string, allMatches: Match[]) {
  const out: {
    matchId: string;
    date: string;
    minutes: number;
    started: boolean;
    subIn?: number;
    subOut?: number;
  }[] = [];

  for (const match of allMatches) {
    if (match.status !== "finished" && match.status !== "live") continue;

    const app = match.appearances?.find((a) => a.playerId === playerId);
    if (app) {
      const subIn = match.events.find(
        (e) => e.type === "sub_in" && e.playerId === playerId
      );
      const subOut = match.events.find(
        (e) => e.type === "sub_out" && e.playerId === playerId
      );
      out.push({
        matchId: match.id,
        date: match.date,
        minutes: Math.max(0, app.minutes || 0),
        started: Boolean(app.started),
        subIn: subIn ? Number(subIn.minute) || undefined : undefined,
        subOut: subOut ? Number(subOut.minute) || undefined : undefined,
      });
      continue;
    }

    // Sans feuille de match : cité dans les temps forts → 90′ (même règle stats).
    const involved = match.events.some(
      (e) => e.playerId === playerId || e.assistId === playerId
    );
    if (!involved) continue;
    out.push({
      matchId: match.id,
      date: match.date,
      minutes: 90,
      started: true,
    });
  }

  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function eventLabel(type: MatchEvent["type"]): string {
  switch (type) {
    case "goal":
      return "But";
    case "own_goal":
      return "CSC";
    case "yellow":
      return "Carton jaune";
    case "second_yellow":
      return "2e jaune (rouge)";
    case "red":
      return "Carton rouge (direct)";
    case "sub":
      return "Remplacement";
    case "sub_in":
      return "Entrée";
    case "sub_out":
      return "Sortie";
    default:
      return type;
  }
}
