import { PeriodStandings } from "@/components/period-standings";
import { PitchPageBanner } from "@/components/pitch-page-banner";
import { StandingsLegend } from "@/components/standings-legend";
import { StandingsTabs } from "@/components/standings-tabs";
import { meta } from "@/data/championship";
import { getMergedMatches } from "@/lib/live-results";
import {
  computePeriodStandings,
  periodWinnerIds,
} from "@/lib/period-standings";
import { computeStandings } from "@/lib/stats";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Classement",
  description:
    "Classement P1 Luxembourg : tableau général, tranches de 10 matchs, tour final, montée et descente.",
  alternates: { canonical: "/classement" },
};

export default async function ClassementPage() {
  const matches = await getMergedMatches();
  const standings = computeStandings(matches);
  const periods = computePeriodStandings(matches);

  return (
    <div className="space-y-8">
      <PitchPageBanner
        eyebrow={`Saison ${meta.season}`}
        title="Classement"
        description="Points, différence de buts, forme récente, tranches et répartition domicile / extérieur."
      />
      <StandingsTabs
        standings={standings}
        periodWinnerIds={periodWinnerIds(periods)}
      />
      <StandingsLegend />
      <PeriodStandings periods={periods} />
    </div>
  );
}
