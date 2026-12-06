import { Suspense } from "react";
import { CompareTool } from "@/components/compare-tool";
import { PageHeader } from "@/components/page-header";
import { meta } from "@/data/championship";
import { buildCompareCatalog } from "@/lib/compare";
import { getMergedMatches } from "@/lib/live-results";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Comparer",
  description:
    "Comparez deux clubs ou deux joueurs de la P1 Luxembourg — points, buts, minutes et cartons.",
  alternates: { canonical: "/comparer" },
};

export default async function ComparerPage() {
  const allMatches = await getMergedMatches();
  const catalog = buildCompareCatalog(allMatches);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`Saison ${meta.season}`}
        title="Comparer"
        description="Face-à-face clubs (H2H) ou joueurs (stats + 5 derniers matchs). L’URL se partage."
      />

      <Suspense
        fallback={
          <div className="h-56 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
        }
      >
        <CompareTool
          clubs={catalog.clubs}
          joueurs={catalog.joueurs}
          finishedMatches={catalog.finishedMatches}
        />
      </Suspense>
    </div>
  );
}
