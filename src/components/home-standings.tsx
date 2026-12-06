"use client";

import { useFavoriteClubHighlight } from "@/components/favorite-club";
import { StandingsTable } from "@/components/standings-table";
import type { StandingRow } from "@/data/types";

export function HomeStandings({ rows }: { rows: StandingRow[] }) {
  const highlightTeamId = useFavoriteClubHighlight();
  return (
    <StandingsTable
      rows={rows}
      compact
      highlightTeamId={highlightTeamId}
    />
  );
}
