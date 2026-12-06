"use client";

import { useState } from "react";
import type { GoalsSlice, VenueFilter } from "@/lib/team-dashboard";
import { cn } from "@/lib/utils";

const FILTERS: { id: VenueFilter; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "home", label: "Domicile" },
  { id: "away", label: "Extérieur" },
];

function fmtAvg(n: number) {
  return n.toLocaleString("fr-BE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Répartition buts en chiffres + barres, sans donut. */
export function TeamGoalsDistribution({
  goals,
}: {
  goals: Record<VenueFilter, GoalsSlice>;
}) {
  const [venue, setVenue] = useState<VenueFilter>("all");
  const slice = goals[venue];
  const diff = slice.goalsFor - slice.goalsAgainst;
  const gfAvg = slice.played ? slice.goalsFor / slice.played : 0;
  const gaAvg = slice.played ? slice.goalsAgainst / slice.played : 0;
  const total = Math.max(slice.goalsFor + slice.goalsAgainst, 1);

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Lieu"
        className="inline-flex flex-wrap gap-1 rounded-lg bg-muted/80 p-1"
      >
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={venue === f.id}
            onClick={() => setVenue(f.id)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition",
              venue === f.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 text-center">
        <div>
          <p className="font-display text-4xl font-extrabold tabular-nums text-win">
            {slice.goalsFor}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Marqués</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {fmtAvg(gfAvg)} / match
          </p>
        </div>
        <div>
          <p className="font-display text-4xl font-extrabold tabular-nums text-loss">
            {slice.goalsAgainst}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Encaissés</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {fmtAvg(gaAvg)} / match
          </p>
        </div>
      </div>

      <div className="flex h-3 overflow-hidden rounded-full bg-muted">
        <div
          className="bg-win transition-all"
          style={{ width: `${(100 * slice.goalsFor) / total}%` }}
        />
        <div
          className="bg-loss transition-all"
          style={{ width: `${(100 * slice.goalsAgainst) / total}%` }}
        />
      </div>

      <p className="text-center text-sm">
        Différence{" "}
        <span
          className={cn(
            "font-display text-lg font-bold tabular-nums",
            diff > 0 ? "text-win" : diff < 0 ? "text-loss" : "text-foreground"
          )}
        >
          {diff > 0 ? "+" : ""}
          {diff}
        </span>
        <span className="text-muted-foreground">
          {" "}
          · {slice.played} match{slice.played > 1 ? "s" : ""}
        </span>
      </p>
    </div>
  );
}
