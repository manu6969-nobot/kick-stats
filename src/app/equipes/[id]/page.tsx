import Link from "next/link";
import { notFound } from "next/navigation";
import { CollapsibleSection } from "@/components/collapsible-section";
import { MatchRow } from "@/components/match-row";
import { TeamBadge } from "@/components/team-badge";
import { TeamBilan } from "@/components/team-bilan";
import { TeamCardsPanel } from "@/components/team-cards-panel";
import { TeamGoalsByPeriod } from "@/components/team-goals-by-period";
import { TeamGoalsDistribution } from "@/components/team-goals-distribution";
import { TeamVictoryHighlights } from "@/components/team-victory-highlights";
import { teams } from "@/data/championship";
import {
  getFixtureStakes,
  stakesApplyTo,
  upcomingStakesHorizon,
} from "@/lib/fixture-stakes";
import { getMergedMatches } from "@/lib/live-results";
import {
  getLeagueClubAverages,
  getTeamDashboard,
} from "@/lib/team-dashboard";
import {
  getPlayer,
  getTeam,
  getTeamMatches,
  getTeamPlayers,
  getTeamSeasonStats,
  playerDisplayName,
  positionLabel,
  computeStandings,
} from "@/lib/stats";
import type { Metadata } from "next";


export const revalidate = 60;
export function generateStaticParams() {
  return teams.map((t) => ({ id: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const team = getTeam(id);
  return { title: team?.name ?? "Équipe" };
}

export default async function EquipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const team = getTeam(id);
  if (!team) notFound();

  const allMatches = await getMergedMatches();
  const standings = computeStandings(allMatches);
  const row = standings.find((s) => s.teamId === id)!;
  const rank = standings.findIndex((s) => s.teamId === id) + 1;
  const squad = getTeamPlayers(id);
  const teamMatches = getTeamMatches(id, allMatches);
  const season = getTeamSeasonStats(id, allMatches, 10);
  const dashboard = getTeamDashboard(id, allMatches);
  const league = getLeagueClubAverages(allMatches);
  const statsByPlayer = new Map(
    season.playerStats.map((s) => [s.playerId, s])
  );

  const rankedSquad = [...squad].sort((a, b) => {
    const sa = statsByPlayer.get(a.id);
    const sb = statsByPlayer.get(b.id);
    const ga = sa?.goals ?? 0;
    const gb = sb?.goals ?? 0;
    if (gb !== ga) return gb - ga;
    const aa = sa?.appearances ?? 0;
    const ab = sb?.appearances ?? 0;
    if (ab !== aa) return ab - aa;
    return a.number - b.number;
  });

  const finishedMatches = teamMatches.filter((m) => m.status === "finished");
  const upcomingMatches = teamMatches.filter((m) => m.status !== "finished");
  const stakesHorizon = upcomingStakesHorizon(allMatches);

  return (
    <div className="space-y-8">
      <div className="animate-rise overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
        <div
          className="flex flex-col gap-4 px-6 py-8 text-white sm:flex-row sm:items-center sm:justify-between"
          style={{
            background: `linear-gradient(120deg, ${team.colors.primary}, ${team.colors.primary}dd 50%, #072419)`,
          }}
        >
          <div className="flex items-center gap-4">
            <TeamBadge team={team} size="lg" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/70">
                {team.city}
              </p>
              <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
                {team.name}
              </h1>
              <p className="mt-1 text-sm text-white/80">{team.stadium}</p>
            </div>
          </div>
          <div className="flex flex-col items-stretch gap-3 sm:items-end">
            <div className="flex gap-6 rounded-xl bg-black/20 px-5 py-3 backdrop-blur-sm">
              <div className="text-center">
                <p className="text-xs text-white/60">Rang</p>
                <p className="font-display text-3xl font-bold">{rank}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-white/60">Points</p>
                <p className="font-display text-3xl font-bold">{row.points}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-white/60">Diff</p>
                <p className="font-display text-3xl font-bold tabular-nums">
                  {row.goalDiff > 0 ? "+" : ""}
                  {row.goalDiff}
                </p>
              </div>
            </div>
            <Link
              href={`/comparer?a=${team.id}`}
              className="text-sm font-medium text-score hover:underline"
            >
              Comparer avec un autre club →
            </Link>
          </div>
        </div>
      </div>

      <TeamBilan
        rank={rank}
        points={row.points}
        played={row.played}
        won={row.won}
        drawn={row.drawn}
        lost={row.lost}
        form={row.form}
        dashboard={dashboard}
        league={league}
        cleanSheets={season.cleanSheets}
      />

      <div className="animate-rise-delay-2 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Détails
        </p>

        <CollapsibleSection
          title="Domicile & extérieur"
          description="Bilan séparé selon le lieu."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="font-display text-lg font-bold">À domicile</h3>
              <dl className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
                <div>
                  <dt className="text-muted-foreground">Joués</dt>
                  <dd className="font-display text-2xl font-bold">
                    {row.home.played}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">V / N / D</dt>
                  <dd className="font-display text-2xl font-bold">
                    {row.home.won}/{row.home.drawn}/{row.home.lost}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Buts</dt>
                  <dd className="font-display text-2xl font-bold">
                    {row.home.goalsFor}:{row.home.goalsAgainst}
                  </dd>
                </div>
              </dl>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold">À l&apos;extérieur</h3>
              <dl className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
                <div>
                  <dt className="text-muted-foreground">Joués</dt>
                  <dd className="font-display text-2xl font-bold">
                    {row.away.played}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">V / N / D</dt>
                  <dd className="font-display text-2xl font-bold">
                    {row.away.won}/{row.away.drawn}/{row.away.lost}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Buts</dt>
                  <dd className="font-display text-2xl font-bold">
                    {row.away.goalsFor}:{row.away.goalsAgainst}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Buts & cartons"
          description="Répartition et discipline — sans donuts."
        >
          <div className="space-y-8">
            <div>
              <h3 className="mb-3 font-display text-lg font-bold">Buts</h3>
              <TeamGoalsDistribution goals={dashboard.goals} />
            </div>
            <div>
              <h3 className="mb-3 font-display text-lg font-bold">
                Par tranches de 15 min
              </h3>
              <TeamGoalsByPeriod periods={dashboard.periods} />
            </div>
            <div>
              <h3 className="mb-3 font-display text-lg font-bold">Cartons</h3>
              <TeamCardsPanel
                yellow={dashboard.cards.yellow}
                red={dashboard.cards.red}
                played={dashboard.cards.played}
              />
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Records"
          description="Séries et plus larges victoires."
        >
          <TeamVictoryHighlights records={dashboard.records} />
        </CollapsibleSection>

        {season.topScorers.length > 0 && (
          <CollapsibleSection
            title="Buteurs du club"
            description="Buts issus des temps forts."
          >
            <ol className="divide-y divide-border/70">
              {season.topScorers.slice(0, 10).map((scorer, index) => {
                const player = getPlayer(scorer.playerId);
                if (!player) return null;
                return (
                  <li key={scorer.playerId}>
                    <Link
                      href={`/joueurs/${player.id}`}
                      className="flex items-center gap-4 py-3 hover:bg-muted/40"
                    >
                      <span className="w-6 text-center font-display text-sm font-bold text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary font-display text-sm font-bold text-primary-foreground">
                        {player.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {playerDisplayName(player)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {positionLabel(player.position)}
                          {scorer.appearances > 0
                            ? ` · ${scorer.appearances} match${scorer.appearances > 1 ? "s" : ""}`
                            : ""}
                        </p>
                      </div>
                      <p className="text-right">
                        <span className="block font-display text-2xl font-bold tabular-nums text-pitch">
                          {scorer.goals}
                        </span>
                        {scorer.penalties > 0 && (
                          <span className="block text-[11px] tabular-nums text-muted-foreground">
                            dont {scorer.penalties} pén.
                          </span>
                        )}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </CollapsibleSection>
        )}

        <CollapsibleSection
          title="Effectif"
          description="Trié par buts puis matchs joués."
        >
          <ul className="divide-y divide-border/70">
            {rankedSquad.map((player) => {
              const stats = statsByPlayer.get(player.id);
              const goals = stats?.goals ?? 0;
              const penalties = stats?.penalties ?? 0;
              const apps = stats?.appearances ?? 0;
              const yellow = stats?.yellowCards ?? 0;
              const red = stats?.redCards ?? 0;
              return (
                <li key={player.id}>
                  <Link
                    href={`/joueurs/${player.id}`}
                    className="flex items-center gap-4 py-3 hover:bg-muted/40"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary font-display text-sm font-bold text-primary-foreground">
                      {player.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {playerDisplayName(player)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {positionLabel(player.position)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-right text-sm">
                      <div className="hidden min-w-[4.5rem] sm:block">
                        <p className="font-display text-lg font-bold tabular-nums">
                          {goals} B
                          {penalties > 0 ? (
                            <span className="ml-1 text-xs font-medium text-muted-foreground">
                              dont {penalties} P
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {apps > 0
                            ? `${apps} match${apps > 1 ? "s" : ""}`
                            : "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 tabular-nums text-xs text-muted-foreground">
                          <span
                            className="inline-block h-3.5 w-2.5 rounded-[1px] bg-draw"
                            aria-hidden
                          />
                          {yellow}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums text-xs text-muted-foreground">
                          <span
                            className="inline-block h-3.5 w-2.5 rounded-[1px] bg-loss"
                            aria-hidden
                          />
                          {red}
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </CollapsibleSection>

        <CollapsibleSection
          title="Matchs"
          description="Derniers résultats et prochaines rencontres."
          defaultOpen
        >
          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-bold">
                Derniers résultats
              </h3>
              {[...finishedMatches]
                .reverse()
                .slice(0, 8)
                .map((match) => (
                  <MatchRow key={match.id} match={match} />
                ))}
            </div>
            {upcomingMatches.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold">
                  Prochains matchs
                </h3>
                {upcomingMatches.slice(0, 6).map((match) => (
                  <MatchRow
                    key={match.id}
                    match={match}
                    stakes={
                      stakesApplyTo(match, stakesHorizon)
                        ? getFixtureStakes(match, standings)
                        : null
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </CollapsibleSection>
      </div>
    </div>
  );
}
