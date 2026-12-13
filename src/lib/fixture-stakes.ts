import type { Match, StandingRow, TeamId } from "@/data/types";
import { getTeam } from "@/lib/stats";

/** Même barre que le classement : 3 places de descente en P2. */
export const RELEGATION_SPOTS = 3;

export type SideStake = {
  teamId: TeamId;
  shortName: string;
  rank: number;
  points: number;
  /** Effet d’une victoire, au classement actuel. */
  effect: string;
};

export type FixtureStakes = {
  home: SideStake;
  away: SideStake;
};

function compareRows(
  a: Pick<StandingRow, "points" | "won" | "goalDiff" | "goalsFor">,
  b: Pick<StandingRow, "points" | "won" | "goalDiff" | "goalsFor">
) {
  if (b.points !== a.points) return b.points - a.points;
  if (b.won !== a.won) return b.won - a.won;
  if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
  return b.goalsFor - a.goalsFor;
}

function rankLabel(rank: number) {
  return rank === 1 ? "1er" : `${rank}e`;
}

/** Dernière date couverte par les N prochaines affiches (au-delà, le tableau aura bougé). */
export function upcomingStakesHorizon(
  allMatches: Match[],
  limit = 8
): string | null {
  const upcoming = allMatches
    .filter((m) => m.status === "scheduled" || m.status === "live")
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.kickoff.localeCompare(b.kickoff)
    )
    .slice(0, limit);
  return upcoming.at(-1)?.date ?? null;
}

export function stakesApplyTo(match: Match, horizon: string | null) {
  if (!horizon) return false;
  if (match.status !== "scheduled" && match.status !== "live") return false;
  return match.date <= horizon;
}

type Projected = Pick<
  StandingRow,
  "teamId" | "points" | "won" | "goalDiff" | "goalsFor"
>;

function rankAfterMinWin(teamId: TeamId, standings: StandingRow[]): number {
  const projected: Projected[] = standings.map((row) => {
    if (row.teamId !== teamId) {
      return {
        teamId: row.teamId,
        points: row.points,
        won: row.won,
        goalDiff: row.goalDiff,
        goalsFor: row.goalsFor,
      };
    }
    // Victoire minimale 1-0 : +3 pts, +1 victoire, +1 de diff, +1 but.
    return {
      teamId: row.teamId,
      points: row.points + 3,
      won: row.won + 1,
      goalDiff: row.goalDiff + 1,
      goalsFor: row.goalsFor + 1,
    };
  });
  projected.sort(compareRows);
  return projected.findIndex((row) => row.teamId === teamId) + 1;
}

function effectFor(
  teamId: TeamId,
  standings: StandingRow[]
): string {
  const index = standings.findIndex((row) => row.teamId === teamId);
  const row = standings[index];
  if (!row || index < 0) return "";

  const pointsAfter = row.points + 3;
  const above = standings.slice(0, index);
  const overtaken = above.filter((other) => other.points < pointsAfter);
  const joined = above.filter((other) => other.points === pointsAfter);
  const zoneFrom = standings.length - RELEGATION_SPOTS + 1;
  const inZone = index + 1 >= zoneFrom;
  const rankAfter = rankAfterMinWin(teamId, standings);
  const leavesZone = inZone && rankAfter < zoneFrom;

  if (inZone && !leavesZone) return "reste en zone de descente";
  if (inZone && leavesZone) {
    const passed = overtaken.find((other) => {
      const otherRank = standings.findIndex((s) => s.teamId === other.teamId) + 1;
      return otherRank < zoneFrom;
    });
    const name = passed ? getTeam(passed.teamId)?.shortName : null;
    return name ? `sort de la zone, devant ${name}` : "sort de la zone";
  }

  if (overtaken.length > 0) {
    const names = overtaken
      .slice(0, 2)
      .map((other) => getTeam(other.teamId)?.shortName)
      .filter(Boolean);
    if (names.length === 1) return `passe devant ${names[0]}`;
    if (names.length >= 2 && overtaken.length === 2) {
      return `passe devant ${names[0]} et ${names[1]}`;
    }
    if (names.length >= 1) {
      const rest = overtaken.length - 1;
      return `passe devant ${names[0]} et ${rest} autre${rest > 1 ? "s" : ""}`;
    }
  }

  if (index === 0) return "reste en tête";

  if (joined.length > 0) {
    const name = getTeam(joined[0].teamId)?.shortName;
    if (name) return `rejoint ${name}`;
  }

  const firstInZone = standings[zoneFrom - 1];
  if (firstInZone && row.points - firstInZone.points <= 3) {
    return "reste hors de la zone";
  }

  return `passe à ${pointsAfter} pts (${rankLabel(rankAfter)})`;
}

function side(teamId: TeamId, standings: StandingRow[]): SideStake | null {
  const team = getTeam(teamId);
  const index = standings.findIndex((row) => row.teamId === teamId);
  const row = standings[index];
  if (!team || !row || index < 0) return null;
  return {
    teamId,
    shortName: team.shortName,
    rank: index + 1,
    points: row.points,
    effect: effectFor(teamId, standings),
  };
}

/** Enjeu d’une victoire pour chaque camp, au classement actuel. */
export function getFixtureStakes(
  match: Match,
  standings: StandingRow[]
): FixtureStakes | null {
  if (match.status !== "scheduled" && match.status !== "live") return null;
  const home = side(match.homeTeamId, standings);
  const away = side(match.awayTeamId, standings);
  if (!home || !away) return null;
  return { home, away };
}

export function formatRank(rank: number) {
  return rankLabel(rank);
}
