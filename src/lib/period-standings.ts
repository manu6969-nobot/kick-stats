import type { Match, StandingRow, TeamId } from "@/data/types";
import rbfaPeriods from "../../data/rbfa-match-periods.json";
import { computeStandings } from "@/lib/stats";

/** P1 à 16 clubs : trois périodes RBFA de 10 matchs. */
export const PERIODS = [
  { id: 1, label: "1re tranche" },
  { id: 2, label: "2e tranche" },
  { id: 3, label: "3e tranche" },
] as const;

export type PeriodId = (typeof PERIODS)[number]["id"];

type RbfaPeriodEntry = {
  period: number;
  rbfaId: string;
  rbfaMatchday: number;
};

const PERIOD_BY_MATCH = rbfaPeriods.byMatchId as Record<string, RbfaPeriodEntry>;

export type PeriodStanding = {
  id: PeriodId;
  label: string;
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

function periodFromMatchday(matchday: number): PeriodId {
  if (matchday <= 10) return 1;
  if (matchday <= 20) return 2;
  return 3;
}

/** Période officielle RBFA. Un match avancé ou reporté garde la période de sa fiche. */
export function periodForMatch(match: Match): PeriodId {
  const assigned = PERIOD_BY_MATCH[match.id]?.period;
  if (assigned === 1 || assigned === 2 || assigned === 3) return assigned;
  return periodFromMatchday(match.matchday);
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
  return PERIODS.map((period) => {
    const periodMatches = allMatches.filter(
      (match) => periodForMatch(match) === period.id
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
