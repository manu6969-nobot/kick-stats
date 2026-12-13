import { CalendrierNav } from "@/components/calendrier-nav";
import { MatchRow } from "@/components/match-row";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  getFixtureStakes,
  stakesApplyTo,
  upcomingStakesHorizon,
} from "@/lib/fixture-stakes";
import { getLiveMatchday } from "@/lib/home-pulse";
import { getMergedMatches } from "@/lib/live-results";
import { computeStandings, getMatchdays, getMatchesByMatchday } from "@/lib/stats";
import type { Metadata } from "next";


export const revalidate = 60;
export const metadata: Metadata = {
  title: "Calendrier",
  description:
    "Calendrier et résultats du championnat P1 Luxembourg : toutes les journées, scores et prochaines rencontres.",
  alternates: { canonical: "/calendrier" },
};


export default async function CalendrierPage() {
  const allMatches = await getMergedMatches();
  const standings = computeStandings(allMatches);
  const stakesHorizon = upcomingStakesHorizon(allMatches);
  const matchdays = getMatchdays(allMatches);
  const live = getLiveMatchday(allMatches);
  const liveDay = live?.day ?? null;

  return (
    <div>
      <PageHeader
        eyebrow="Programme officiel"
        title="Calendrier & résultats"
        description={`${allMatches.length} matchs · ${matchdays.length} journées · 8 rencontres par journée.`}
      />

      <CalendrierNav days={matchdays} liveDay={liveDay} />

      <div className="space-y-10">
        {matchdays.map((day) => {
          const dayMatches = getMatchesByMatchday(day, allMatches);
          const allDone = dayMatches.every((m) => m.status === "finished");
          const anyDone = dayMatches.some((m) => m.status === "finished");
          const anyPostponed = dayMatches.some((m) => m.status === "postponed");
          const isLive = liveDay === day;
          return (
            <section
              key={day}
              id={`j${day}`}
              className="content-auto scroll-mt-36 sm:scroll-mt-28"
            >
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h2 className="font-display text-2xl font-bold">
                  Journée {day}
                </h2>
                <Badge
                  variant={
                    isLive ? "default" : allDone ? "secondary" : "default"
                  }
                >
                  {isLive
                    ? "En cours"
                    : allDone
                      ? "Terminée"
                      : anyDone
                        ? "En cours"
                        : anyPostponed
                          ? "Reports"
                          : "À venir"}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {dayMatches[0]?.date}
                  {dayMatches.at(-1)?.date !== dayMatches[0]?.date &&
                    ` → ${dayMatches.at(-1)?.date}`}
                </span>
              </div>
              <div className="space-y-2">
                {dayMatches.map((match) => (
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
            </section>
          );
        })}
      </div>
    </div>
  );
}
