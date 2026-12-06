import { FormDots } from "@/components/form-dots";
import type { LeagueClubAverages, TeamDashboard } from "@/lib/team-dashboard";
import type { TeamFormResult } from "@/lib/stats";
import { cn } from "@/lib/utils";

function fmt1(n: number) {
  return n.toLocaleString("fr-BE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function fmtPct(n: number) {
  return `${Math.round(n * 100)} %`;
}

type Metric = {
  label: string;
  club: number;
  league: number;
  format: (n: number) => string;
  /** higher = le club est meilleur au-dessus de la moyenne */
  better: "higher" | "lower";
};

function CompareRow({ metric }: { metric: Metric }) {
  const { label, club, league, format, better } = metric;
  const delta = club - league;
  const good =
    Math.abs(delta) < 1e-9
      ? "neutral"
      : better === "higher"
        ? delta > 0
          ? "good"
          : "bad"
        : delta < 0
          ? "good"
          : "bad";
  const max = Math.max(club, league, 0.01);
  const clubPct = Math.min(100, (club / max) * 100);
  const leaguePct = Math.min(100, (league / max) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-sm tabular-nums text-muted-foreground">
          <span
            className={cn(
              "font-display text-lg font-bold",
              good === "good" && "text-win",
              good === "bad" && "text-loss",
              good === "neutral" && "text-foreground"
            )}
          >
            {format(club)}
          </span>
          <span className="mx-1.5 text-muted-foreground/70">vs</span>
          <span className="tabular-nums">{format(league)}</span>
          <span className="ml-1 text-xs">ligue</span>
        </p>
      </div>
      <div className="relative h-2.5 rounded-full bg-muted">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-pitch/80"
          style={{ width: `${clubPct}%` }}
        />
        <div
          className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-background"
          style={{ left: `${leaguePct}%` }}
          title={`Moyenne ligue : ${format(league)}`}
        />
      </div>
      <p
        className={cn(
          "text-xs tabular-nums",
          good === "good" && "text-win",
          good === "bad" && "text-loss",
          good === "neutral" && "text-muted-foreground"
        )}
      >
        {delta > 0 ? "+" : ""}
        {format(delta)} vs moyenne
      </p>
    </div>
  );
}

export function TeamBilan({
  rank,
  points,
  played,
  won,
  drawn,
  lost,
  form,
  dashboard,
  league,
  cleanSheets,
}: {
  rank: number;
  points: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  form: TeamFormResult[];
  dashboard: TeamDashboard;
  league: LeagueClubAverages;
  cleanSheets: number;
}) {
  const g = dashboard.goals.all;
  const club = {
    pointsPerGame: played ? points / played : 0,
    goalsForPerGame: played ? g.goalsFor / played : 0,
    goalsAgainstPerGame: played ? g.goalsAgainst / played : 0,
    cleanSheetRate: played ? cleanSheets / played : 0,
    yellowPerGame: played ? dashboard.cards.yellow / played : 0,
    redPerGame: played ? dashboard.cards.red / played : 0,
    winRate: played ? won / played : 0,
  };

  const metrics: Metric[] = [
    {
      label: "Points / match",
      club: club.pointsPerGame,
      league: league.pointsPerGame,
      format: fmt1,
      better: "higher",
    },
    {
      label: "Buts marqués / match",
      club: club.goalsForPerGame,
      league: league.goalsForPerGame,
      format: fmt1,
      better: "higher",
    },
    {
      label: "Buts encaissés / match",
      club: club.goalsAgainstPerGame,
      league: league.goalsAgainstPerGame,
      format: fmt1,
      better: "lower",
    },
    {
      label: "% clean sheets",
      club: club.cleanSheetRate,
      league: league.cleanSheetRate,
      format: fmtPct,
      better: "higher",
    },
    {
      label: "Jaunes / match",
      club: club.yellowPerGame,
      league: league.yellowPerGame,
      format: fmt1,
      better: "lower",
    },
    {
      label: "% victoires",
      club: club.winRate,
      league: league.winRate,
      format: fmtPct,
      better: "higher",
    },
  ];

  return (
    <section className="animate-rise-delay-1 space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pitch">
          Bilan
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          Club vs moyenne ligue
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Comparaison au rythme par match · {league.teamsSampled} clubs.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
        <div className="grid grid-cols-2 gap-3 border-b border-border/70 p-4 sm:grid-cols-4 sm:gap-4 sm:p-5">
          <div>
            <p className="text-xs text-muted-foreground">Rang</p>
            <p className="font-display text-3xl font-extrabold tabular-nums text-pitch">
              {rank}
              <span className="text-base font-semibold text-muted-foreground">
                {rank === 1 ? "er" : "e"}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Bilan</p>
            <p className="font-display text-3xl font-extrabold tabular-nums">
              {won}
              <span className="text-base font-medium text-muted-foreground">
                V
              </span>{" "}
              {drawn}
              <span className="text-base font-medium text-muted-foreground">
                N
              </span>{" "}
              {lost}
              <span className="text-base font-medium text-muted-foreground">
                D
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Points</p>
            <p className="font-display text-3xl font-extrabold tabular-nums text-pitch">
              {points}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Forme</p>
            <div className="mt-2">
              <FormDots form={form} />
            </div>
          </div>
        </div>

        <div className="space-y-5 p-4 sm:p-5">
          {metrics.map((m) => (
            <CompareRow key={m.label} metric={m} />
          ))}
        </div>
      </div>
    </section>
  );
}
