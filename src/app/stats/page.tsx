import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PitchPageBanner } from "@/components/pitch-page-banner";
import {
  StatsChapterCard,
  StatsChapters,
} from "@/components/stats-chapters";
import { StatsOverviewKpis } from "@/components/stats-overview-kpis";
import { TeamBadge } from "@/components/team-badge";
import { meta } from "@/data/championship";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getMergedMatches } from "@/lib/live-results";
import {
  fmt1,
  fmtPct,
  getGlobalSeasonStats,
  type LeaderRow,
} from "@/lib/global-stats";
import { getTeam } from "@/lib/stats";
import type { Metadata } from "next";


export const revalidate = 60;
export const metadata: Metadata = {
  title: "Stats globales",
  description:
    "Vue d’ensemble de la saison P1 Luxembourg : leaders buteurs, minutes, cartons et stats d’équipes.",
  alternates: { canonical: "/stats" },
};

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function LeaderBoard({
  title,
  rows,
  primaryLabel,
  secondaryLabel,
}: {
  title: string;
  rows: LeaderRow[];
  primaryLabel: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
      <div className="border-b border-border/70 px-4 py-3">
        <h3 className="font-display text-lg font-bold">{title}</h3>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
          Aucune donnée.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 text-center">#</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead className="text-center">{primaryLabel}</TableHead>
              {secondaryLabel && (
                <TableHead className="text-center">{secondaryLabel}</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => {
              const team = row.teamId ? getTeam(row.teamId) : undefined;
              return (
                <TableRow key={`${title}-${row.id}`}>
                  <TableCell className="text-center font-display font-bold text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={row.href}
                      className="font-medium hover:text-primary"
                    >
                      {row.name}
                    </Link>
                    {team && (
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <TeamBadge team={team} size="sm" />
                        {team.shortName}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-center font-display text-lg font-bold tabular-nums text-pitch">
                    {row.primary}
                    {row.penalties != null && row.penalties > 0 && (
                      <span className="mt-0.5 block text-[11px] font-medium tabular-nums text-muted-foreground">
                        dont {row.penalties} pén.
                      </span>
                    )}
                  </TableCell>
                  {secondaryLabel && (
                    <TableCell className="text-center tabular-nums text-muted-foreground">
                      {row.secondary ?? "—"}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export default async function StatsGlobalesPage() {
  const allMatches = await getMergedMatches();
  const stats = getGlobalSeasonStats(allMatches, 5);
  const o = stats.overview;
  const maxPeriod = Math.max(...stats.periods.map((p) => p.goals), 1);

  const topScorer = stats.players.scorers[0];
  const topAttack = stats.clubs.attack[0];
  const topRef = stats.referees.busiest[0];

  const apercu = (
    <>
      <Section
        title="Vue d’ensemble"
        description="Volumes et moyennes de la saison en cours."
      >
        <StatsOverviewKpis
          items={[
            {
              label: "Matchs joués",
              value: o.finished,
              hint: `${o.scheduled} à venir`,
            },
            {
              label: "Buts",
              value: o.goals,
              hint: `${fmt1(o.goalsPerMatch)} / match`,
              accent: "text-pitch",
            },
            {
              label: "Jaunes",
              value: o.yellowCards,
              hint: `${fmt1(o.yellowPerMatch)} / match`,
              accent: "text-draw",
            },
            {
              label: "Rouges",
              value: o.redTotal,
              hint: `${o.redDirect} directs · ${o.secondYellows} 2e j.`,
              accent: "text-loss",
            },
            {
              label: "Victoires dom.",
              value: o.homeWins,
              hint: fmtPct(o.homeWins, o.finished),
            },
            {
              label: "Nuls / Ext.",
              value: `${o.draws} / ${o.awayWins}`,
              hint: `${fmtPct(o.draws, o.finished)} nuls · ${fmtPct(o.awayWins, o.finished)} ext.`,
            },
            { label: "Buts domicile", value: o.homeGoals },
            { label: "Buts extérieur", value: o.awayGoals },
            { label: "Pénaltys", value: o.penalties },
            { label: "CSC", value: o.ownGoals },
            {
              label: "Clean sheets",
              value: o.cleanSheets,
              hint: "par équipe-match",
            },
            { label: "0-0", value: o.goallessDraws },
          ]}
        />
      </Section>

      <Section
        title="Explorer par chapitre"
        description="Choisis une catégorie — plus besoin de scroller toute la page."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatsChapterCard
            chapter="joueurs"
            title="Joueurs"
            description="Buteurs, passeurs, minutes et cartons."
            highlight={
              topScorer
                ? `${topScorer.name} · ${topScorer.primary} buts`
                : undefined
            }
          />
          <StatsChapterCard
            chapter="clubs"
            title="Clubs"
            description="Attaque, défense, points et cartons."
            highlight={
              topAttack
                ? `${topAttack.name} · ${topAttack.primary} BP`
                : undefined
            }
          />
          <StatsChapterCard
            chapter="arbitres"
            title="Arbitres"
            description="Matchs dirigés et sévérité."
            highlight={
              topRef
                ? `${topRef.name} · ${topRef.primary} matchs`
                : undefined
            }
          />
          <Link
            href="/comparer"
            className="flex w-full flex-col rounded-xl border border-border/80 bg-card px-5 py-5 text-left shadow-sm transition hover:border-primary/40 hover:bg-pitch/[0.03]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pitch">
              Outil
            </p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight">
              Comparer
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Deux clubs ou deux joueurs face à face.
            </p>
            <span className="mt-3 text-sm font-medium text-pitch">Voir →</span>
          </Link>
        </div>
      </Section>

      <Section title="Extrêmes" description="Matchs les plus marquants.">
        <div className="grid gap-3 sm:grid-cols-2">
          {stats.extremes.highestScoring && (
            <Link
              href={stats.extremes.highestScoring.href}
              className="rounded-xl border border-border/80 bg-card px-5 py-5 shadow-sm transition hover:border-primary/40"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Plus de buts
              </p>
              <p className="mt-2 font-display text-2xl font-bold">
                {stats.extremes.highestScoring.label}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {stats.extremes.highestScoring.total} buts au total
              </p>
            </Link>
          )}
          {stats.extremes.biggestWin && (
            <Link
              href={stats.extremes.biggestWin.href}
              className="rounded-xl border border-border/80 bg-card px-5 py-5 shadow-sm transition hover:border-primary/40"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Plus large victoire
              </p>
              <p className="mt-2 font-display text-2xl font-bold">
                {stats.extremes.biggestWin.label}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Écart de {stats.extremes.biggestWin.margin} buts
              </p>
            </Link>
          )}
        </div>
      </Section>

      <Section
        title="Buts par tranche de 15 min"
        description="Répartition de tous les buts (hors tirs au but)."
      >
        <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
          {stats.periods.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3"
            >
              <p className="text-sm text-muted-foreground">{p.label}</p>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-pitch"
                  style={{ width: `${(100 * p.goals) / maxPeriod}%` }}
                />
              </div>
              <p className="text-right font-display font-bold tabular-nums">
                {p.goals}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Scores les plus fréquents"
        description="Écart affiché du plus grand au plus petit (ex. 2-1)."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.scorelines.map((s) => (
            <div
              key={s.score}
              className="rounded-xl border border-border/80 bg-card px-4 py-4 text-center shadow-sm"
            >
              <p className="font-display text-2xl font-extrabold tabular-nums">
                {s.score}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {s.count} fois
              </p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );

  const joueurs = (
    <Section
      title="Joueurs"
      description="Leaders individuels — voir aussi /joueurs."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <LeaderBoard
          title="Buteurs"
          rows={stats.players.scorers}
          primaryLabel="Buts"
          secondaryLabel={
            stats.players.assists.length > 0 ? "Passes" : undefined
          }
        />
        {stats.players.assists.length > 0 && (
          <LeaderBoard
            title="Passeurs"
            rows={stats.players.assists}
            primaryLabel="Passes"
            secondaryLabel="Buts"
          />
        )}
        <LeaderBoard
          title="Temps de jeu"
          rows={stats.players.minutes}
          primaryLabel="Min"
          secondaryLabel="MJ"
        />
        <LeaderBoard
          title="Cartons jaunes"
          rows={stats.players.yellows}
          primaryLabel="Jaunes"
          secondaryLabel="Rouges"
        />
        <LeaderBoard
          title="Expulsions"
          rows={stats.players.reds}
          primaryLabel="Rouges"
          secondaryLabel="2e j."
        />
      </div>
      <p className="text-sm text-muted-foreground">
        <Link href="/joueurs" className="hover:text-primary">
          Classements joueurs complets →
        </Link>
      </p>
    </Section>
  );

  const clubs = (
    <Section title="Clubs" description="Extrêmes collectifs — voir aussi /equipes.">
      <div className="grid gap-4 lg:grid-cols-2">
        <LeaderBoard
          title="Meilleure attaque"
          rows={stats.clubs.attack}
          primaryLabel="BP"
          secondaryLabel="BC"
        />
        <LeaderBoard
          title="Meilleure défense"
          rows={stats.clubs.defense}
          primaryLabel="BC"
          secondaryLabel="CS"
        />
        <LeaderBoard
          title="Points"
          rows={stats.clubs.points}
          primaryLabel="Pts"
          secondaryLabel="Diff"
        />
        <LeaderBoard
          title="Clean sheets"
          rows={stats.clubs.cleanSheets}
          primaryLabel="CS"
          secondaryLabel="MJ"
        />
        <LeaderBoard
          title="Cartons jaunes"
          rows={stats.clubs.yellows}
          primaryLabel="Jaunes"
          secondaryLabel="Rouges"
        />
        <LeaderBoard
          title="Cartons rouges"
          rows={stats.clubs.reds}
          primaryLabel="Rouges"
          secondaryLabel="Jaunes"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        <Link href="/equipes" className="hover:text-primary">
          Fiches clubs →
        </Link>
        {" · "}
        <Link href="/classement" className="hover:text-primary">
          Classement →
        </Link>
      </p>
    </Section>
  );

  const arbitres = (
    <Section
      title="Arbitres"
      description="Centraux les plus sollicités et les plus sévères."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <LeaderBoard
          title="Plus de matchs"
          rows={stats.referees.busiest}
          primaryLabel="Matchs"
          secondaryLabel="Jaunes"
        />
        <LeaderBoard
          title="Moyenne jaunes / match"
          rows={stats.referees.yellowAvg}
          primaryLabel="Moy."
          secondaryLabel="Matchs"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        <Link href="/arbitres" className="hover:text-primary">
          Stats arbitres →
        </Link>
      </p>
    </Section>
  );

  return (
    <div className="space-y-8">
      <PitchPageBanner
        eyebrow={`Saison ${meta.season}`}
        title="Stats globales"
        description={`Tous les critères issus des feuilles RBFA — ${o.finished} matchs terminés sur ${o.totalMatches}, ${o.teams} clubs, ${o.players} joueurs.`}
      />

      <Suspense
        fallback={
          <div className="h-40 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
        }
      >
        <StatsChapters
          chapters={{
            apercu,
            joueurs,
            clubs,
            arbitres,
          }}
        />
      </Suspense>
    </div>
  );
}
