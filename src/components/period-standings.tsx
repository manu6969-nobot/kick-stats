"use client";

import { useFavoriteClubHighlight } from "@/components/favorite-club";
import { StandingsTable } from "@/components/standings-table";
import { getTeam } from "@/lib/stats";
import type { PeriodStanding } from "@/lib/period-standings";

export function PeriodStandings({ periods }: { periods: PeriodStanding[] }) {
  const highlightTeamId = useFavoriteClubHighlight();

  return (
    <section className="space-y-6" aria-labelledby="tranches-title">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pitch">
          Périodes
        </p>
        <h2
          id="tranches-title"
          className="mt-1 font-display text-2xl font-bold sm:text-3xl"
        >
          Classements de tranche
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Trois périodes de 10 matchs, selon le calendrier initial. Un match
          reporté reste dans sa tranche, même s’il se joue plus tard.
          Départage : points, victoires, puis différence de buts.
        </p>
      </div>

      <div className="space-y-8">
        {periods.map((period) => (
          <PeriodBlock
            key={period.id}
            period={period}
            highlightTeamId={highlightTeamId}
          />
        ))}
      </div>
    </section>
  );
}

function PeriodBlock({
  period,
  highlightTeamId,
}: {
  period: PeriodStanding;
  highlightTeamId?: string;
}) {
  const winner = period.winnerTeamId
    ? getTeam(period.winnerTeamId)
    : undefined;
  const tied = period.tiedLeaderIds
    .map((id) => getTeam(id)?.shortName)
    .filter(Boolean);
  const leader = period.started ? getTeam(period.rows[0]?.teamId ?? "") : undefined;

  let status = "À venir";
  if (period.complete && winner) {
    status = `Terminée · vainqueur ${winner.name}`;
  } else if (period.complete && tied.length > 1) {
    status = `Terminée · égalité ${tied.join(" / ")}`;
  } else if (period.started) {
    status = `En cours · ${period.playedMatches}/${period.totalMatches} matchs`;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <h3 className="font-display text-xl font-bold">
          {period.label}
          <span className="ml-2 text-sm font-medium text-muted-foreground">
            journées {period.from} à {period.to}
          </span>
        </h3>
        <p className="text-sm text-muted-foreground">{status}</p>
      </div>

      {!period.started ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          Aucun match joué dans cette tranche pour le moment.
        </p>
      ) : (
        <>
          {period.complete && tied.length > 1 && (
            <p className="text-sm text-muted-foreground">
              Égalité en tête après points, victoires et différence : le
              vainqueur se joue en test-match.
            </p>
          )}
          {!period.complete && leader && tied.length === 0 && (
            <p className="text-sm text-muted-foreground">
              En tête pour l’instant : {leader.name}.
            </p>
          )}
          <StandingsTable
            rows={period.rows}
            highlightTeamId={highlightTeamId}
            relegationSpots={0}
            markPeriodLeader
            winnerTeamId={period.winnerTeamId}
            showWinsOnMobile
          />
        </>
      )}
    </div>
  );
}
