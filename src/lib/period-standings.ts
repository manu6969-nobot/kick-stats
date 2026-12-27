import type { Match, StandingRow, TeamId } from "@/data/types";
import { computeStandings } from "@/lib/stats";

/** P1 à 16 clubs : trois tranches de 10 journées, d’après le calendrier initial. */
export const PERIOD_MATCHDAYS = [
  { id: 1, label: "1re tranche", from: 1, to: 10 },
  { id: 2, label: "2e tranche", from: 11, to: 20 },
  { id: 3, label: "3e tranche", from: 21, to: 30 },
] as const;

export type PeriodId = (typeof PERIOD_MATCHDAYS)[number]["id"];

export type PeriodStanding = {
  id: PeriodId;
  label: string;
  from: number;
  to: number;
  rows: StandingRow[];
  playedMatches: number;
  totalMatches: number;
  complete: boolean;
  started: boolean;
  /** Vainqueur selon B7.23, seulement si la tranche est terminée et départagée. */
  winnerTeamId: TeamId | null;
  /** Tête à égalité de points, victoires et différence : test-match si la tranche est finie. */
  tiedLeaderIds: TeamId[];
};

function isFinished(match: Match) {
  return (
    match.status === "finished" &&
    match.homeScore != null &&
    match.awayScore != null
  );
}

/** Classement de période : points, victoires, différence de buts (art. B7.23). */
export function sortPeriodStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    return b.goalsFor - a.goalsFor;
  });
}

function leadersTied(a: StandingRow, b: StandingRow) {
  return (
    a.points === b.points && a.won === b.won && a.goalDiff === b.goalDiff
  );
}

export function computePeriodStandings(
  allMatches: Match[]
): PeriodStanding[] {
  return PERIOD_MATCHDAYS.map((period) => {
    const periodMatches = allMatches.filter(
      (match) => match.matchday >= period.from && match.matchday <= period.to
    );
    const playedMatches = periodMatches.filter(isFinished).length;
    const totalMatches = periodMatches.length;
    const complete = totalMatches > 0 && playedMatches === totalMatches;
    const started = playedMatches > 0;
    const rows = sortPeriodStandings(computeStandings(periodMatches));

    let winnerTeamId: TeamId | null = null;
    let tiedLeaderIds: TeamId[] = [];

    if (started && rows.length >= 2 && leadersTied(rows[0], rows[1])) {
      tiedLeaderIds = rows
        .filter((row) => leadersTied(row, rows[0]))
        .map((row) => row.teamId);
    } else if (complete && rows[0] && rows[0].played > 0) {
      winnerTeamId = rows[0].teamId;
    }

    return {
      id: period.id,
      label: period.label,
      from: period.from,
      to: period.to,
      rows,
      playedMatches,
      totalMatches,
      complete,
      started,
      winnerTeamId,
      tiedLeaderIds,
    };
  });
}

export function periodWinnerIds(periods: PeriodStanding[]): TeamId[] {
  return periods
    .map((period) => period.winnerTeamId)
    .filter((id): id is TeamId => id != null);
}
