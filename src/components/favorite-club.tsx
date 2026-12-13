"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ArrowRight, Star } from "lucide-react";
import { MatchRow } from "@/components/match-row";
import { getFixtureStakes } from "@/lib/fixture-stakes";
import { TeamBadge } from "@/components/team-badge";
import { teams } from "@/data/championship";
import type { Match, StandingRow, Team } from "@/data/types";
import {
  readFavoriteClubId,
  subscribeFavoriteClub,
  writeFavoriteClubId,
} from "@/lib/favorite-club";
import { cn } from "@/lib/utils";

type FavoriteClubContextValue = {
  clubId: string | null;
  club: Team | null;
  setClubId: (teamId: string | null) => void;
  /** true après hydratation client (localStorage lu). */
  ready: boolean;
};

const FavoriteClubContext = createContext<FavoriteClubContextValue | null>(
  null
);

const TEAMS_SORTED = [...teams].sort((a, b) =>
  a.name.localeCompare(b.name, "fr")
);

function getServerSnapshot() {
  return null;
}

/** false pendant SSR / 1er pass hydratation, true ensuite — sans mismatch. */
function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

export function FavoriteClubProvider({ children }: { children: ReactNode }) {
  const isClient = useIsClient();
  const storedId = useSyncExternalStore(
    subscribeFavoriteClub,
    readFavoriteClubId,
    getServerSnapshot
  );

  const clubId =
    isClient && storedId && teams.some((t) => t.id === storedId)
      ? storedId
      : null;

  const setClubId = useCallback((teamId: string | null) => {
    const valid =
      teamId && teams.some((t) => t.id === teamId) ? teamId : null;
    writeFavoriteClubId(valid);
  }, []);

  const club = useMemo(
    () => (clubId ? teams.find((t) => t.id === clubId) ?? null : null),
    [clubId]
  );

  const value = useMemo(
    () => ({ clubId, club, setClubId, ready: isClient }),
    [clubId, club, setClubId, isClient]
  );

  return (
    <FavoriteClubContext.Provider value={value}>
      {children}
    </FavoriteClubContext.Provider>
  );
}

export function useFavoriteClub() {
  const ctx = useContext(FavoriteClubContext);
  if (!ctx) {
    throw new Error("useFavoriteClub must be used within FavoriteClubProvider");
  }
  return ctx;
}

/** Sélecteur compact pour le header. */
export function FavoriteClubPicker({ className }: { className?: string }) {
  const { clubId, setClubId } = useFavoriteClub();

  return (
    <label
      className={cn(
        "flex min-w-0 items-center gap-1.5 text-xs text-white/70",
        className
      )}
    >
      <Star
        className={cn(
          "size-3.5 shrink-0",
          clubId ? "fill-score text-score" : "text-white/45"
        )}
        aria-hidden
      />
      <span className="sr-only">Mon club</span>
      <select
        value={clubId ?? ""}
        onChange={(e) => setClubId(e.target.value || null)}
        aria-label="Choisir mon club"
        className="max-w-[9.5rem] cursor-pointer truncate rounded-md border border-white/20 bg-white/10 px-2 py-1.5 text-xs font-medium text-white outline-none transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-score/60 sm:max-w-[11rem]"
      >
        <option value="" className="bg-white text-pitch-deep">
          Mon club
        </option>
        {TEAMS_SORTED.map((team) => (
          <option
            key={team.id}
            value={team.id}
            className="bg-white text-pitch-deep"
          >
            {team.shortName} — {team.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Bloc accueil : rang + prochain match du club favori. */
export function FavoriteClubHomeCard({
  standings,
  upcoming,
}: {
  standings: StandingRow[];
  upcoming: Match[];
}) {
  const { club, clubId, ready, setClubId } = useFavoriteClub();

  if (!ready) {
    return (
      <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
    );
  }

  if (!club || !clubId) {
    return (
      <section
        aria-label="Choisir mon club"
        className="rounded-xl border border-dashed border-border/80 bg-card/60 px-4 py-5 sm:px-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pitch">
              Personnaliser
            </p>
            <h2 className="mt-1 font-display text-xl font-bold sm:text-2xl">
              Suivre mon club
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choisis ton équipe : elle sera mise en avant sur l’accueil et le
              classement.
            </p>
          </div>
          <select
            value=""
            onChange={(e) => setClubId(e.target.value || null)}
            aria-label="Choisir mon club"
            className="min-h-11 w-full max-w-xs rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground sm:min-h-10"
          >
            <option value="">Sélectionner un club…</option>
            {TEAMS_SORTED.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </div>
      </section>
    );
  }

  const rank = standings.findIndex((s) => s.teamId === clubId) + 1;
  const row = standings.find((s) => s.teamId === clubId);
  const nextMatch = upcoming.find(
    (m) => m.homeTeamId === clubId || m.awayTeamId === clubId
  );

  return (
    <section aria-label={`Mon club · ${club.name}`} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pitch">
            Mon club
          </p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
            <TeamBadge team={club} size="md" />
            {club.name}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/equipes/${club.id}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-pitch hover:underline"
          >
            Fiche club
            <ArrowRight className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setClubId(null)}
            className="text-sm text-muted-foreground underline-offset-2 hover:underline"
          >
            Changer
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
        <Link
          href="/classement"
          className="rounded-xl border border-border/80 bg-card p-4 shadow-sm transition hover:border-primary/30"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Classement
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold tabular-nums text-pitch">
            {rank > 0 ? `${rank}${rank === 1 ? "er" : "e"}` : "—"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {row
              ? `${row.points} pts · ${row.won}V ${row.drawn}N ${row.lost}D · ${row.goalsFor}:${row.goalsAgainst}`
              : "Pas encore de match joué"}
          </p>
        </Link>

        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Prochain match
          </p>
          {nextMatch ? (
            <MatchRow
              match={nextMatch}
              stakes={getFixtureStakes(nextMatch, standings)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucun match à venir pour ce club.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Surligne la ligne du club favori dans un tableau de classement. */
export function useFavoriteClubHighlight() {
  const { clubId, ready } = useFavoriteClub();
  return ready ? clubId ?? undefined : undefined;
}
