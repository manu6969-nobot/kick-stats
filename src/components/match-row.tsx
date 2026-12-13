import Link from "next/link";
import type { Match } from "@/data/types";
import { formatDate, getTeam } from "@/lib/stats";
import { formatRank, type FixtureStakes } from "@/lib/fixture-stakes";
import { TeamBadge } from "@/components/team-badge";
import { Badge } from "@/components/ui/badge";

export function MatchRow({
  match,
  stakes,
}: {
  match: Match;
  stakes?: FixtureStakes | null;
}) {
  const home = getTeam(match.homeTeamId)!;
  const away = getTeam(match.awayTeamId)!;
  const played = match.status === "finished";
  const postponed = match.status === "postponed";
  const showStakes =
    !!stakes && (match.status === "scheduled" || match.status === "live");

  return (
    <Link
      href={`/matchs/${match.id}`}
      className="group relative flex min-h-[3.5rem] flex-col rounded-lg border border-border/70 bg-card px-3 py-3 transition hover:border-primary/30 hover:shadow-sm active:bg-muted/40 sm:px-4"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
      <div className="flex items-center justify-end gap-2 sm:gap-3">
        <span className="hidden text-right text-sm font-medium sm:block">{home.name}</span>
        <span className="text-right text-sm font-medium sm:hidden">{home.shortName}</span>
        <TeamBadge team={home} size="sm" />
      </div>

      <div className="flex min-w-[4.5rem] flex-col items-center justify-center">
        {played ? (
          <span className="animate-score-pop font-display text-xl font-bold tabular-nums tracking-wide sm:text-2xl">
            {match.homeScore} – {match.awayScore}
          </span>
        ) : postponed ? (
          <span className="font-display text-sm font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Remis
          </span>
        ) : (
          <span className="font-display text-lg font-semibold tabular-nums text-muted-foreground">
            {match.kickoff}
          </span>
        )}
        <span className="mt-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">
          {formatDate(match.date)}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <TeamBadge team={away} size="sm" />
        <span className="hidden text-sm font-medium sm:block">{away.name}</span>
        <span className="text-sm font-medium sm:hidden">{away.shortName}</span>
      </div>
      </div>

      {match.status === "live" && (
        <Badge className="absolute right-2 top-2 bg-loss text-white">Live</Badge>
      )}
      {postponed && (
        <Badge className="absolute right-2 top-2 border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300">
          Remis
        </Badge>
      )}
      {showStakes && stakes && (
        <p className="mt-2 border-t border-border/60 pt-2 text-center text-[11px] leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">
            {stakes.home.shortName} {formatRank(stakes.home.rank)} ·{" "}
            {stakes.home.points} pts
          </span>
          {" · "}
          {stakes.home.effect}
          <span className="mx-1.5 text-border">|</span>
          <span className="font-medium text-foreground">
            {stakes.away.shortName} {formatRank(stakes.away.rank)} ·{" "}
            {stakes.away.points} pts
          </span>
          {" · "}
          {stakes.away.effect}
          <span className="mt-0.5 block text-[10px] uppercase tracking-wider">
            Si victoire, au classement actuel
          </span>
        </p>
      )}
    </Link>
  );
}
