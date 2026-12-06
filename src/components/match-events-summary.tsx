import Link from "next/link";
import { MatchEventIcon } from "@/components/match-event-icon";
import { TeamBadge } from "@/components/team-badge";
import type { MatchEvent, MatchStats, Team } from "@/data/types";
import { eventLabel } from "@/lib/live-results-shared";
import { getPlayer, playerDisplayName } from "@/lib/stats";
import { cn } from "@/lib/utils";

const GOAL_TYPES = new Set(["goal", "own_goal"]);
const CARD_TYPES = new Set(["yellow", "second_yellow", "red"]);

/** Exposé pour savoir si un résumé cartons a du sens. */
export function matchHasCards(events: MatchEvent[]) {
  return events.some((e) => CARD_TYPES.has(e.type));
}

function isPenaltyEvent(event: MatchEvent) {
  const detail = event.detail?.toLowerCase() ?? "";
  return detail.includes("penalty") || detail.includes("pénal");
}

function eventPlayerLabel(event: MatchEvent) {
  const player = event.playerId ? getPlayer(event.playerId) : undefined;
  if (player) return { player, label: playerDisplayName(player) };
  if (event.detail) {
    return {
      player: undefined,
      label: event.detail
        .replace(/^(penalty|csc)\s*[·•-]?\s*/i, "")
        .trim(),
    };
  }
  return { player: undefined, label: eventLabel(event.type) };
}

/** Vrai si les barres possession/tirs RBFA ont du contenu utile. */
export function hasUsefulMatchStatBars(stats?: MatchStats | null): boolean {
  if (!stats) return false;
  const values = [
    ...stats.possession,
    ...stats.shots,
    ...stats.shotsOnTarget,
    ...stats.corners,
    ...stats.fouls,
    ...stats.passes,
  ];
  return values.some((v) => v > 0);
}

function EventLine({
  event,
  align = "left",
  tone = "default",
}: {
  event: MatchEvent;
  align?: "left" | "right";
  tone?: "default" | "onDark";
}) {
  const { player, label } = eventPlayerLabel(event);
  const penalty = isPenaltyEvent(event);
  const ownGoal = event.type === "own_goal";
  const name = (
    <>
      {player ? (
        <Link
          href={`/joueurs/${player.id}`}
          className={cn(
            "font-medium hover:underline",
            tone === "onDark" ? "text-white hover:text-score" : "hover:text-primary"
          )}
        >
          {label}
        </Link>
      ) : (
        <span className="font-medium">{label}</span>
      )}
      {penalty ? " (P)" : ""}
      {ownGoal ? " (CSC)" : ""}
    </>
  );

  return (
    <p
      className={cn(
        "flex items-center gap-1.5 text-sm",
        align === "right" && "justify-end text-right",
        tone === "onDark" ? "text-white/85" : "text-foreground"
      )}
    >
      {align === "right" && (
        <span className="tabular-nums text-xs opacity-70">{event.minute}′</span>
      )}
      {align === "left" && (
        <MatchEventIcon
          type={event.type}
          penalty={penalty}
          className="size-3.5 shrink-0"
        />
      )}
      <span className="min-w-0 truncate">{name}</span>
      {align === "left" && (
        <span className="tabular-nums text-xs opacity-70">{event.minute}′</span>
      )}
      {align === "right" && (
        <MatchEventIcon
          type={event.type}
          penalty={penalty}
          className="size-3.5 shrink-0"
        />
      )}
    </p>
  );
}

/** Liste compacte sous le score (hero). */
export function MatchScoreScorers({
  events,
  homeId,
  awayId,
}: {
  events: MatchEvent[];
  homeId: string;
  awayId: string;
}) {
  const goals = events
    .filter((e) => GOAL_TYPES.has(e.type))
    .sort((a, b) => a.minute - b.minute);
  if (goals.length === 0) return null;

  const homeGoals = goals.filter((e) =>
    e.type === "own_goal" ? e.teamId === awayId : e.teamId === homeId
  );
  const awayGoals = goals.filter((e) =>
    e.type === "own_goal" ? e.teamId === homeId : e.teamId === awayId
  );

  return (
    <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-start gap-3 border-t border-white/10 pt-5">
      <div className="space-y-1.5">
        {homeGoals.map((ev, i) => (
          <EventLine
            key={ev.id ?? `hg-${i}`}
            event={ev}
            align="right"
            tone="onDark"
          />
        ))}
      </div>
      <span className="pt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
        Buts
      </span>
      <div className="space-y-1.5">
        {awayGoals.map((ev, i) => (
          <EventLine
            key={ev.id ?? `ag-${i}`}
            event={ev}
            align="left"
            tone="onDark"
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Cartons par équipe — les buteurs sont déjà sous le score (pas de doublon).
 * Affiché quand les barres RBFA possession/tirs sont absentes.
 */
export function MatchEventsSummary({
  events,
  home,
  away,
}: {
  events: MatchEvent[];
  home: Team;
  away: Team;
}) {
  const cards = [...events]
    .filter((e) => CARD_TYPES.has(e.type))
    .sort((a, b) => a.minute - b.minute);
  if (cards.length === 0) return null;

  const columns = [
    { team: home, cards: cards.filter((e) => e.teamId === home.id) },
    { team: away, cards: cards.filter((e) => e.teamId === away.id) },
  ];

  return (
    <section className="animate-rise-delay-1 space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold">Cartons</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Les buteurs sont sous le score — stats possession/tirs non fournies
          pour cette rencontre.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {columns.map(({ team, cards: c }) => (
          <div
            key={team.id}
            className="rounded-xl border border-border/80 bg-card p-4 shadow-sm sm:p-5"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <TeamBadge team={team} size="sm" />
              <h3 className="font-display text-lg font-bold">{team.name}</h3>
            </div>
            {c.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun carton</p>
            ) : (
              <ul className="space-y-1.5">
                {c.map((ev, i) => (
                  <li key={ev.id ?? `c-${team.id}-${i}`}>
                    <EventLine event={ev} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
