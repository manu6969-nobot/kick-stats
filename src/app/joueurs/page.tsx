import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PlayersFilters } from "@/components/players-filters";
import { players } from "@/data/championship";
import { getMergedMatches } from "@/lib/live-results";
import { PERF_MIN_MINUTES } from "@/lib/player-performance";
import { getAllPlayerSeasonStats } from "@/lib/stats";
import type { Metadata } from "next";


export const revalidate = 60;
export const metadata: Metadata = {
  title: "Joueurs",
  description:
    "Stats joueurs P1 Luxembourg : buteurs, temps de jeu, performance, cartons et effectifs.",
  alternates: { canonical: "/joueurs" },
};

export default async function JoueursPage() {
  const allMatches = await getMergedMatches();
  const seasonStats = getAllPlayerSeasonStats(allMatches);
  const scorersCount = seasonStats.filter((s) => s.goals > 0).length;
  const minutesCount = seasonStats.filter((s) => s.minutes > 0).length;
  const cardsCount = seasonStats.filter(
    (s) => s.yellowCards > 0 || s.redCards > 0
  ).length;
  const perfCount = seasonStats.filter(
    (s) => s.minutes >= PERF_MIN_MINUTES
  ).length;

  return (
    <div>
      <PageHeader
        eyebrow="Individuels"
        title="Stats joueurs"
        description={`${players.length} joueurs · ${scorersCount} buteur${scorersCount > 1 ? "s" : ""} · ${perfCount} noté${perfCount > 1 ? "s" : ""} · ${cardsCount} avec carton${cardsCount > 1 ? "s" : ""} · ${minutesCount} avec temps de jeu.`}
      />
      <p className="mb-6 -mt-4 text-sm">
        <Link
          href="/comparer?type=joueurs"
          className="font-medium text-pitch hover:underline"
        >
          Comparer deux joueurs →
        </Link>
      </p>

      {players.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-card px-4 py-12 text-center text-muted-foreground">
          Aucun joueur saisi pour l&apos;instant.
        </p>
      ) : (
        <Suspense
          fallback={
            <div className="h-40 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
          }
        >
          <PlayersFilters seasonStats={seasonStats} />
        </Suspense>
      )}
    </div>
  );
}
