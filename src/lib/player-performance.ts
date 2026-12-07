import type { PlayerSeasonStats, Position } from "@/data/types";

/** Minutes mini pour une note fiable (évite les échantillons trop petits). */
export const PERF_MIN_MINUTES = 180;

/** Poids des buts /90 selon le poste (un but DEF vaut plus qu’un but ATT). */
const GOAL_WEIGHT: Record<Position, number> = {
  ATT: 12,
  MIL: 16,
  DEF: 22,
  GB: 3,
};

const START_WEIGHT = 15;
const YELLOW_WEIGHT = 4;
const RED_WEIGHT = 20;

export type PlayerPerformance = {
  eligible: boolean;
  /** Note normalisée 0–100 (null si inéligible). */
  score: number | null;
  /** Score brut avant normalisation. */
  raw: number;
  goalsPer90: number;
  startShare: number;
  yellowPer90: number;
  redPer90: number;
};

function per90(value: number, minutes: number) {
  if (minutes <= 0) return 0;
  return (90 * value) / minutes;
}

/** Score brut (poste + buts + titularisations − cartons). */
export function rawPlayerPerformance(
  stats: Pick<
    PlayerSeasonStats,
    "minutes" | "appearances" | "starts" | "goals" | "yellowCards" | "redCards"
  >,
  position: Position
): Omit<PlayerPerformance, "score"> {
  const minutes = Math.max(0, stats.minutes || 0);
  const appearances = Math.max(0, stats.appearances || 0);
  const starts = Math.max(0, stats.starts || 0);
  const goals = Math.max(0, stats.goals || 0);
  const yellows = Math.max(0, stats.yellowCards || 0);
  const reds = Math.max(0, stats.redCards || 0);

  const goalsPer90 = per90(goals, minutes);
  const yellowPer90 = per90(yellows, minutes);
  const redPer90 = per90(reds, minutes);
  const startShare = appearances > 0 ? starts / appearances : 0;

  const raw =
    GOAL_WEIGHT[position] * goalsPer90 +
    START_WEIGHT * startShare -
    YELLOW_WEIGHT * yellowPer90 -
    RED_WEIGHT * redPer90;

  return {
    eligible: minutes >= PERF_MIN_MINUTES,
    raw,
    goalsPer90,
    startShare,
    yellowPer90,
    redPer90,
  };
}

/**
 * Calcule les notes 0–100 en normalisant le score brut
 * sur l’ensemble des joueurs éligibles (≥ PERF_MIN_MINUTES).
 */
export function rankPlayerPerformances(
  entries: { playerId: string; position: Position; stats: PlayerSeasonStats }[]
): Map<string, PlayerPerformance> {
  const computed = entries.map((e) => {
    const base = rawPlayerPerformance(e.stats, e.position);
    return { playerId: e.playerId, ...base };
  });

  const eligibleRaws = computed
    .filter((c) => c.eligible)
    .map((c) => c.raw);
  const min = eligibleRaws.length ? Math.min(...eligibleRaws) : 0;
  const max = eligibleRaws.length ? Math.max(...eligibleRaws) : 0;
  const span = max - min;

  const out = new Map<string, PlayerPerformance>();
  for (const c of computed) {
    let score: number | null = null;
    if (c.eligible) {
      score =
        span < 1e-9 ? 50 : Math.round(((c.raw - min) / span) * 100);
      score = Math.max(0, Math.min(100, score));
    }
    out.set(c.playerId, {
      eligible: c.eligible,
      score,
      raw: c.raw,
      goalsPer90: c.goalsPer90,
      startShare: c.startShare,
      yellowPer90: c.yellowPer90,
      redPer90: c.redPer90,
    });
  }
  return out;
}

export function formatPerfScore(score: number | null | undefined) {
  if (score == null) return "—";
  return String(score);
}
