"use client";

import {
  GOAL_PERIODS,
  type TeamDashboard,
} from "@/lib/team-dashboard";

/** Tranches de 15 min en barres — sans donut. */
export function TeamGoalsByPeriod({
  periods,
}: {
  periods: TeamDashboard["periods"];
}) {
  const max = Math.max(
    1,
    ...GOAL_PERIODS.map((p) =>
      Math.max(periods[p.id].goalsFor, periods[p.id].goalsAgainst)
    )
  );

  return (
    <div className="space-y-3">
      {GOAL_PERIODS.map((p) => {
        const slice = periods[p.id];
        return (
          <div key={p.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{p.label}</span>
              <span className="tabular-nums">
                <span className="font-semibold text-win">{slice.goalsFor}</span>
                <span className="mx-1">·</span>
                <span className="font-semibold text-loss">
                  {slice.goalsAgainst}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-win"
                  style={{ width: `${(100 * slice.goalsFor) / max}%` }}
                />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-loss"
                  style={{ width: `${(100 * slice.goalsAgainst) / max}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
      <p className="pt-1 text-center text-[11px] text-muted-foreground">
        Vert = marqués · Rouge = encaissés
      </p>
    </div>
  );
}
