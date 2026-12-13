"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { TeamBadge } from "@/components/team-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { players, teams } from "@/data/championship";
import type { Player, PlayerSeasonStats, Team } from "@/data/types";
import {
  PERF_MIN_MINUTES,
  formatPerfScore,
  rankPlayerPerformances,
  type PlayerPerformance,
} from "@/lib/player-performance";
import {
  formatGoalsPerMatch,
  formatMinutesPerGoal,
  playerDisplayName,
  positionLabel,
} from "@/lib/stats";
import { cn } from "@/lib/utils";

type SortDir = "asc" | "desc";
type SortValue = string | number | null | undefined;

function compareSortValues(a: SortValue, b: SortValue, dir: SortDir) {
  const emptyA = a == null || a === "";
  const emptyB = b == null || b === "";
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;
  let cmp = 0;
  if (typeof a === "number" && typeof b === "number") cmp = a - b;
  else cmp = String(a).localeCompare(String(b), "fr", { numeric: true });
  return dir === "asc" ? cmp : -cmp;
}

function useSortableRows<T>(
  rows: T[],
  defaultKey: string,
  defaultDir: SortDir,
  getValue: (row: T, key: string) => SortValue
) {
  const [sortKey, setSortKey] = useState(defaultKey);
  const [sortDir, setSortDir] = useState<SortDir>(defaultDir);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const primary = compareSortValues(
        getValue(a, sortKey),
        getValue(b, sortKey),
        sortDir
      );
      if (primary !== 0) return primary;
      return compareSortValues(
        getValue(a, "player"),
        getValue(b, "player"),
        "asc"
      );
    });
    return copy;
  }, [rows, sortKey, sortDir, getValue]);

  function requestSort(key: string, preferDesc = false) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir(preferDesc ? "desc" : "asc");
  }

  return { sorted, sortKey, sortDir, requestSort };
}

function SortableTh({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  preferDesc = false,
  className,
  title,
}: {
  label: string;
  column: string;
  sortKey: string;
  sortDir: SortDir;
  onSort: (key: string, preferDesc?: boolean) => void;
  preferDesc?: boolean;
  className?: string;
  title?: string;
}) {
  const active = sortKey === column;
  return (
    <TableHead className={className} title={title}>
      <button
        type="button"
        onClick={() => onSort(column, preferDesc)}
        className={cn(
          "inline-flex min-h-9 w-full items-center gap-1 rounded-md px-0.5 text-inherit transition hover:text-foreground",
          className?.includes("text-center") && "justify-center",
          active ? "font-semibold text-foreground" : "font-medium"
        )}
        aria-sort={
          active ? (sortDir === "asc" ? "ascending" : "descending") : "none"
        }
      >
        <span>{label}</span>
        <span
          className={cn(
            "font-mono text-[10px] leading-none",
            active ? "text-pitch" : "text-muted-foreground/70"
          )}
          aria-hidden
        >
          {active ? (sortDir === "asc" ? "▲" : "▼") : "◇"}
        </span>
      </button>
    </TableHead>
  );
}

type PlayerRow = {
  player: Player;
  team: Team;
  goals: number;
  penalties: number;
  assists: number;
  appearances: number;
  starts: number;
  subsIn: number;
  subsOut: number;
  minutes: number;
  yellowCards: number;
  secondYellows: number;
  redCards: number;
  minutesPerGoal?: number;
  performance?: PlayerPerformance;
};

const POSITIONS = [
  { id: "all", label: "Tous" },
  { id: "GB", label: "Gardiens" },
  { id: "DEF", label: "Défenseurs" },
  { id: "MIL", label: "Milieux" },
  { id: "ATT", label: "Attaquants" },
] as const;

type PosFilter = (typeof POSITIONS)[number]["id"];
type MainTab =
  | "effectif"
  | "buteurs"
  | "passeurs"
  | "temps"
  | "cartons"
  | "perf";

const MAIN_TABS: MainTab[] = [
  "buteurs",
  "passeurs",
  "temps",
  "perf",
  "cartons",
  "effectif",
];

function parseVue(raw: string | null): MainTab {
  if (raw && (MAIN_TABS as string[]).includes(raw)) return raw as MainTab;
  return "buteurs";
}

function parsePoste(raw: string | null): PosFilter {
  if (raw && POSITIONS.some((p) => p.id === raw)) return raw as PosFilter;
  return "all";
}

function parseClub(raw: string | null): string {
  if (raw && teams.some((t) => t.id === raw)) return raw;
  return "all";
}

/** Limite initiale du DOM sur mobile / listes longues. */
const PAGE_SIZE = 40;

/** Moyenne de minutes / match, arrondie à l’entier. */
function avgMinutesRounded(row: PlayerRow) {
  if (row.appearances <= 0) return 0;
  return Math.round(row.minutes / row.appearances);
}

function rowSortValue(row: PlayerRow, key: string): SortValue {
  switch (key) {
    case "number":
      return row.player.number;
    case "player":
      return `${row.player.lastName} ${row.player.firstName}`;
    case "team":
      return row.team.name;
    case "position":
      return positionLabel(row.player.position);
    case "goals":
      return row.goals;
    case "penalties":
      return row.penalties;
    case "goalsAvg":
      return row.appearances > 0 ? row.goals / row.appearances : null;
    case "minutesPerGoal":
      return row.minutesPerGoal ?? null;
    case "assists":
      return row.assists;
    case "appearances":
      return row.appearances;
    case "starts":
      return row.starts;
    case "subsIn":
      return row.subsIn;
    case "subsOut":
      return row.subsOut;
    case "minutes":
      return row.minutes;
    case "avgMinutes":
      return avgMinutesRounded(row);
    case "yellowCards":
      return row.yellowCards;
    case "secondYellows":
      return row.secondYellows;
    case "redCards":
      return Math.max(0, row.redCards - row.secondYellows);
    case "perf":
      return row.performance?.score ?? null;
    case "goalsPer90":
      return row.performance?.goalsPer90 ?? null;
    case "startShare":
      return row.performance?.startShare ?? null;
    default:
      return null;
  }
}

function buildRows(seasonStats: PlayerSeasonStats[]): PlayerRow[] {
  const statsByPlayer = new Map(seasonStats.map((s) => [s.playerId, s]));
  const teamById = new Map(teams.map((t) => [t.id, t]));

  const rows: PlayerRow[] = [];
  for (const player of players) {
    const team = teamById.get(player.teamId);
    if (!team) continue;
    const stats = statsByPlayer.get(player.id);
    const row: PlayerRow = {
      player,
      team,
      goals: stats?.goals ?? 0,
      penalties: stats?.penalties ?? 0,
      assists: stats?.assists ?? 0,
      appearances: stats?.appearances ?? 0,
      starts: stats?.starts ?? 0,
      subsIn: stats?.subsIn ?? 0,
      subsOut: stats?.subsOut ?? 0,
      minutes: stats?.minutes ?? 0,
      yellowCards: stats?.yellowCards ?? 0,
      secondYellows: stats?.secondYellows ?? 0,
      redCards: stats?.redCards ?? 0,
    };
    if (stats?.minutesPerGoal != null) row.minutesPerGoal = stats.minutesPerGoal;
    rows.push(row);
  }

  const ranks = rankPlayerPerformances(
    rows.map((r) => ({
      playerId: r.player.id,
      position: r.player.position,
      stats: statsByPlayer.get(r.player.id) ?? {
        playerId: r.player.id,
        appearances: r.appearances,
        starts: r.starts,
        subsIn: r.subsIn,
        subsOut: r.subsOut,
        goals: r.goals,
        penalties: r.penalties,
        assists: r.assists,
        yellowCards: r.yellowCards,
        secondYellows: r.secondYellows,
        redCards: r.redCards,
        minutes: r.minutes,
      },
    }))
  );
  for (const row of rows) {
    row.performance = ranks.get(row.player.id);
  }

  return rows.sort((a, b) => {
    const byTeam = a.team.name.localeCompare(b.team.name, "fr");
    if (byTeam !== 0) return byTeam;
    return a.player.lastName.localeCompare(b.player.lastName, "fr");
  });
}

const TEAMS_SORTED = [...teams].sort((a, b) => a.name.localeCompare(b.name, "fr"));

function usePagedRows<T>(rows: T[]) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [prevRows, setPrevRows] = useState(rows);
  if (rows !== prevRows) {
    setPrevRows(rows);
    setLimit(PAGE_SIZE);
  }
  const visible = rows.slice(0, limit);
  const remaining = rows.length - visible.length;
  const showMore =
    remaining > 0 ? (
      <div className="flex justify-center pt-3">
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE_SIZE)}
          className="min-h-11 rounded-md border border-border/80 bg-card px-4 text-sm font-medium text-foreground transition hover:border-primary/40"
        >
          Voir plus ({remaining} restant{remaining > 1 ? "s" : ""})
        </button>
      </div>
    ) : null;
  return { visible, showMore };
}

export function PlayersFilters({
  seasonStats,
}: {
  seasonStats: PlayerSeasonStats[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tab = parseVue(searchParams.get("vue"));
  const position = parsePoste(searchParams.get("poste"));
  const teamId = parseClub(searchParams.get("club"));

  function updateParams(patch: {
    vue?: MainTab;
    club?: string;
    poste?: PosFilter;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    const nextVue = patch.vue ?? tab;
    const nextClub = patch.club ?? teamId;
    const nextPoste = patch.poste ?? position;

    if (nextVue === "buteurs") params.delete("vue");
    else params.set("vue", nextVue);

    if (nextClub === "all") params.delete("club");
    else params.set("club", nextClub);

    if (nextVue !== "effectif" || nextPoste === "all") params.delete("poste");
    else params.set("poste", nextPoste);

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const allRows = useMemo(() => buildRows(seasonStats), [seasonStats]);

  const clubRows = useMemo(() => {
    if (teamId === "all") return allRows;
    return allRows.filter((r) => r.player.teamId === teamId);
  }, [allRows, teamId]);

  const filtered = useMemo(() => {
    return clubRows.filter(({ player }) => {
      if (position !== "all" && player.position !== position) return false;
      return true;
    });
  }, [clubRows, position]);

  const scorers = useMemo(
    () =>
      [...clubRows]
        .filter((r) => r.goals > 0)
        .sort((a, b) => b.goals - a.goals || b.assists - a.assists),
    [clubRows]
  );

  const assistsLeaders = useMemo(
    () =>
      [...clubRows]
        .filter((r) => r.assists > 0)
        .sort((a, b) => b.assists - a.assists || b.goals - a.goals),
    [clubRows]
  );

  const minutesLeaders = useMemo(
    () =>
      [...clubRows]
        .filter((r) => r.minutes > 0)
        .sort(
          (a, b) =>
            b.minutes - a.minutes ||
            b.appearances - a.appearances ||
            a.player.lastName.localeCompare(b.player.lastName, "fr")
        ),
    [clubRows]
  );

  const perfLeaders = useMemo(
    () =>
      [...clubRows]
        .filter((r) => r.performance?.eligible && r.performance.score != null)
        .sort(
          (a, b) =>
            (b.performance?.score ?? 0) - (a.performance?.score ?? 0) ||
            b.minutes - a.minutes ||
            a.player.lastName.localeCompare(b.player.lastName, "fr")
        ),
    [clubRows]
  );

  const cardsLeaders = useMemo(
    () =>
      [...clubRows]
        .filter((r) => r.yellowCards > 0 || r.redCards > 0)
        .sort(
          (a, b) =>
            b.yellowCards - a.yellowCards ||
            b.redCards - a.redCards ||
            b.secondYellows - a.secondYellows ||
            a.player.lastName.localeCompare(b.player.lastName, "fr")
        ),
    [clubRows]
  );

  const selectedTeam = TEAMS_SORTED.find((t) => t.id === teamId);
  const showAssists = assistsLeaders.length > 0 || tab === "passeurs";
  const hasAnyAssists = allRows.some((r) => r.assists > 0);
  const activeTab =
    tab === "passeurs" && !hasAnyAssists ? "buteurs" : tab;

  const tabs = (
    [
      { id: "buteurs" as const, label: `Buteurs (${scorers.length})` },
      ...(hasAnyAssists
        ? [
            {
              id: "passeurs" as const,
              label: `Passeurs (${assistsLeaders.length})`,
            },
          ]
        : []),
      { id: "temps" as const, label: `Temps de jeu (${minutesLeaders.length})` },
      { id: "perf" as const, label: `Perf. (${perfLeaders.length})` },
      { id: "cartons" as const, label: `Cartons (${cardsLeaders.length})` },
      { id: "effectif" as const, label: `Effectif (${clubRows.length})` },
    ] as const
  );

  const clubFilter = (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Équipe
      </p>
      <div className="scroll-fade-x scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <button
          type="button"
          onClick={() => updateParams({ club: "all" })}
          className={cn(
            "min-h-11 shrink-0 rounded-md border px-3 py-1.5 text-sm font-medium transition sm:min-h-0",
            teamId === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
          )}
        >
          Toutes
        </button>
        {TEAMS_SORTED.map((team) => (
          <button
            key={team.id}
            type="button"
            onClick={() => updateParams({ club: team.id })}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium transition sm:min-h-0",
              teamId === team.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            <TeamBadge team={team} size="sm" />
            {team.shortName}
          </button>
        ))}
      </div>
      {selectedTeam && (
        <p className="text-sm text-muted-foreground">
          Filtre actif :{" "}
          <span className="font-medium text-foreground">{selectedTeam.name}</span>
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Vues joueurs"
        className="scroll-fade-x scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:rounded-lg sm:bg-muted/80 sm:p-1 sm:px-1"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activeTab === item.id}
            onClick={() => updateParams({ vue: item.id })}
            className={cn(
              "min-h-11 shrink-0 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition sm:min-h-0 sm:py-1.5",
              activeTab === item.id
                ? "bg-primary text-primary-foreground shadow-sm sm:bg-background sm:text-foreground"
                : "bg-muted/80 text-muted-foreground hover:text-foreground sm:bg-transparent"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {clubFilter}

      {activeTab === "effectif" && (
        <div className="space-y-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Poste
            </p>
            <div className="scroll-fade-x scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {POSITIONS.map((pos) => {
                const count =
                  pos.id === "all"
                    ? clubRows.length
                    : clubRows.filter((r) => r.player.position === pos.id)
                        .length;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => updateParams({ poste: pos.id })}
                    className={cn(
                      "min-h-11 shrink-0 rounded-md border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition sm:min-h-0",
                      position === pos.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    {pos.label}
                    <span className="ml-1 opacity-70">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-sm font-medium">
            {filtered.length} joueur{filtered.length > 1 ? "s" : ""}
            {position !== "all"
              ? ` · ${POSITIONS.find((p) => p.id === position)?.label}`
              : ""}
            {selectedTeam ? ` · ${selectedTeam.shortName}` : ""}
          </p>

          <PlayersTable key={`${teamId}-${position}`} rows={filtered} />
        </div>
      )}

      {activeTab === "buteurs" &&
        (scorers.length === 0 ? (
          <EmptyStats message="Aucun buteur enregistré pour l’instant. Les buts apparaîtront ici dès que les stats joueurs seront saisies." />
        ) : (
          <LeaderTable
            rows={scorers}
            mode="goals"
            showAssists={showAssists && hasAnyAssists}
          />
        ))}

      {activeTab === "passeurs" && hasAnyAssists && (
        <LeaderTable
          rows={assistsLeaders}
          mode="assists"
          showAssists={hasAnyAssists}
        />
      )}

      {activeTab === "temps" &&
        (minutesLeaders.length === 0 ? (
          <EmptyStats message="Aucun temps de jeu calculé pour l’instant." />
        ) : (
          <MinutesTable rows={minutesLeaders} />
        ))}

      {activeTab === "perf" &&
        (perfLeaders.length === 0 ? (
          <EmptyStats
            message={`Aucune note pour l’instant (minimum ${PERF_MIN_MINUTES}′ jouées).`}
          />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Note 0–100 selon le poste : buts/90, % de titularisations, cartons.
              Minimum {PERF_MIN_MINUTES}′.
            </p>
            <PerfTable rows={perfLeaders} />
          </div>
        ))}

      {activeTab === "cartons" &&
        (cardsLeaders.length === 0 ? (
          <EmptyStats message="Aucun carton enregistré pour l’instant." />
        ) : (
          <CardsTable rows={cardsLeaders} />
        ))}
    </div>
  );
}

function EmptyStats({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
      {message}
    </p>
  );
}

function PlayersTable({ rows }: { rows: PlayerRow[] }) {
  const { sorted, sortKey, sortDir, requestSort } = useSortableRows(
    rows,
    "team",
    "asc",
    rowSortValue
  );
  const { visible, showMore } = usePagedRows(sorted);

  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
        Aucun joueur ne correspond à ces filtres.
      </p>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortableTh
                label="N°"
                column="number"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="w-12 text-center"
              />
              <SortableTh
                label="Joueur"
                column="player"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
              />
              <SortableTh
                label="Équipe"
                column="team"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
              />
              <SortableTh
                label="Poste"
                column="position"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                className="hidden sm:table-cell"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(({ player, team }) => (
              <TableRow key={player.id} className="content-auto">
                <TableCell className="text-center font-display font-bold tabular-nums text-muted-foreground">
                  {player.number}
                </TableCell>
                <TableCell>
                  <Link
                    href={`/joueurs/${player.id}`}
                    className="font-medium hover:text-primary"
                  >
                    {playerDisplayName(player)}
                  </Link>
                  <p className="text-xs text-muted-foreground sm:hidden">
                    {positionLabel(player.position)}
                  </p>
                </TableCell>
                <TableCell>
                  <Link
                    href={`/equipes/${team.id}`}
                    className="flex items-center gap-2 hover:text-primary"
                  >
                    <TeamBadge team={team} size="sm" />
                    <span className="text-sm">{team.shortName}</span>
                  </Link>
                </TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">
                  {positionLabel(player.position)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {showMore}
    </div>
  );
}

function LeaderTable({
  rows,
  mode,
  showAssists,
}: {
  rows: PlayerRow[];
  mode: "goals" | "assists";
  showAssists: boolean;
}) {
  const { sorted, sortKey, sortDir, requestSort } = useSortableRows(
    rows,
    mode === "goals" ? "goals" : "assists",
    "desc",
    rowSortValue
  );
  const { visible, showMore } = usePagedRows(sorted);

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 text-center">#</TableHead>
              <SortableTh
                label="Joueur"
                column="player"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
              />
              <SortableTh
                label="Équipe"
                column="team"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                className="hidden sm:table-cell"
              />
              <SortableTh
                label="Buts"
                column="goals"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="text-center"
              />
              {mode === "goals" && (
                <SortableTh
                  label="Pén."
                  column="penalties"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={requestSort}
                  preferDesc
                  className="text-center"
                  title="Buts inscrits sur penalty"
                />
              )}
              {mode === "goals" && (
                <>
                  <SortableTh
                    label="Moy."
                    column="goalsAvg"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={requestSort}
                    preferDesc
                    className="text-center"
                    title="Buts par match joué"
                  />
                  <SortableTh
                    label="Min/but"
                    column="minutesPerGoal"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={requestSort}
                    className="hidden text-center sm:table-cell"
                    title="Un but toutes les X minutes (minutes jouées ÷ buts)"
                  />
                </>
              )}
              {showAssists && (
                <SortableTh
                  label="Passes"
                  column="assists"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={requestSort}
                  preferDesc
                  className="hidden text-center sm:table-cell"
                />
              )}
              <SortableTh
                label="MJ"
                column="appearances"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center md:table-cell"
              />
              <SortableTh
                label="Min"
                column="minutes"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center md:table-cell"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row, index) => {
              const {
                player,
                team,
                goals,
                penalties,
                assists,
                appearances,
                minutes,
                minutesPerGoal,
              } = row;
              const goalsAvg = formatGoalsPerMatch(goals, appearances);
              const minPerGoal = formatMinutesPerGoal(minutes, goals);
              return (
                <TableRow key={player.id} className="content-auto">
                  <TableCell className="text-center font-display font-bold text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/joueurs/${player.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {playerDisplayName(player)}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground sm:hidden">
                      <TeamBadge team={team} size="sm" />
                      {team.shortName}
                      {mode === "goals" && goals > 0
                        ? ` · moy. ${goalsAvg}${
                            penalties > 0
                              ? ` · ${penalties} pén.`
                              : ""
                          }${
                            minutesPerGoal != null
                              ? ` · 1/${minutesPerGoal}′`
                              : ""
                          }`
                        : ""}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={team} size="sm" />
                      <span className="text-sm">{team.shortName}</span>
                    </div>
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-center font-display tabular-nums",
                      mode === "goals" && "text-lg font-bold text-pitch"
                    )}
                  >
                    {goals}
                  </TableCell>
                  {mode === "goals" && (
                    <TableCell className="text-center font-display tabular-nums">
                      {penalties}
                    </TableCell>
                  )}
                  {mode === "goals" && (
                    <>
                      <TableCell className="text-center font-display tabular-nums text-muted-foreground">
                        {goalsAvg}
                      </TableCell>
                      <TableCell
                        className="hidden text-center font-display tabular-nums text-muted-foreground sm:table-cell"
                        title={
                          minutesPerGoal != null
                            ? `Un but toutes les ${minutesPerGoal} minutes`
                            : undefined
                        }
                      >
                        {minPerGoal}
                      </TableCell>
                    </>
                  )}
                  {showAssists && (
                    <TableCell
                      className={cn(
                        "hidden text-center font-display tabular-nums sm:table-cell",
                        mode === "assists" && "text-lg font-bold text-pitch"
                      )}
                    >
                      {assists}
                    </TableCell>
                  )}
                  <TableCell className="hidden text-center tabular-nums md:table-cell">
                    {appearances}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums text-muted-foreground md:table-cell">
                    {minutes}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {showMore}
    </div>
  );
}

function MinutesTable({ rows }: { rows: PlayerRow[] }) {
  const { sorted, sortKey, sortDir, requestSort } = useSortableRows(
    rows,
    "minutes",
    "desc",
    rowSortValue
  );
  const { visible, showMore } = usePagedRows(sorted);

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 text-center">#</TableHead>
              <SortableTh
                label="Joueur"
                column="player"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
              />
              <SortableTh
                label="Équipe"
                column="team"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                className="hidden sm:table-cell"
              />
              <SortableTh
                label="MJ"
                column="appearances"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center md:table-cell"
              />
              <SortableTh
                label="Tit."
                column="starts"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center md:table-cell"
              />
              <SortableTh
                label="Entrées"
                column="subsIn"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center sm:table-cell"
              />
              <SortableTh
                label="Sorties"
                column="subsOut"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center sm:table-cell"
              />
              <SortableTh
                label="Min"
                column="minutes"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="text-center"
              />
              <SortableTh
                label="Moy."
                column="avgMinutes"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="text-center"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row, index) => {
              const {
                player,
                team,
                appearances,
                starts,
                subsIn,
                subsOut,
                minutes,
              } = row;
              const avg = avgMinutesRounded(row);
              return (
                <TableRow key={player.id} className="content-auto">
                  <TableCell className="text-center font-display font-bold text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/joueurs/${player.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {playerDisplayName(player)}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground sm:hidden">
                      <TeamBadge team={team} size="sm" />
                      {team.shortName} · {appearances} MJ
                      {subsIn > 0 || subsOut > 0
                        ? ` · +${subsIn}/−${subsOut}`
                        : ""}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={team} size="sm" />
                      <span className="text-sm">{team.shortName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums md:table-cell">
                    {appearances}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums md:table-cell">
                    {starts}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums text-[#1a9e3f] sm:table-cell">
                    {subsIn}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums text-loss sm:table-cell">
                    {subsOut}
                  </TableCell>
                  <TableCell className="text-center font-display text-lg font-bold tabular-nums text-pitch">
                    {minutes}
                  </TableCell>
                  <TableCell className="text-center font-display tabular-nums text-muted-foreground">
                    {avg}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {showMore}
    </div>
  );
}

function PerfTable({ rows }: { rows: PlayerRow[] }) {
  const { sorted, sortKey, sortDir, requestSort } = useSortableRows(
    rows,
    "perf",
    "desc",
    rowSortValue
  );
  const { visible, showMore } = usePagedRows(sorted);

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 text-center">#</TableHead>
              <SortableTh
                label="Joueur"
                column="player"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
              />
              <SortableTh
                label="Équipe"
                column="team"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                className="hidden sm:table-cell"
              />
              <SortableTh
                label="Poste"
                column="position"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                className="hidden text-center md:table-cell"
              />
              <SortableTh
                label="Min"
                column="minutes"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center sm:table-cell"
              />
              <SortableTh
                label="Tit. %"
                column="startShare"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center md:table-cell"
              />
              <SortableTh
                label="Buts/90"
                column="goalsPer90"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center lg:table-cell"
              />
              <SortableTh
                label="Note"
                column="perf"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="text-center"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row, index) => {
              const { player, team, minutes, performance } = row;
              const startPct = performance
                ? Math.round(performance.startShare * 100)
                : 0;
              const goals90 = performance
                ? performance.goalsPer90.toLocaleString("fr-BE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : "—";
              return (
                <TableRow key={player.id} className="content-auto">
                  <TableCell className="text-center font-display font-bold text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/joueurs/${player.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {playerDisplayName(player)}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground sm:hidden">
                      <TeamBadge team={team} size="sm" />
                      {team.shortName} · {positionLabel(player.position)}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={team} size="sm" />
                      <span className="text-sm">{team.shortName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-center text-sm md:table-cell">
                    {positionLabel(player.position)}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums sm:table-cell">
                    {minutes}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums md:table-cell">
                    {startPct}%
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums lg:table-cell">
                    {goals90}
                  </TableCell>
                  <TableCell className="text-center font-display text-lg font-bold tabular-nums text-pitch">
                    {formatPerfScore(performance?.score)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {showMore}
    </div>
  );
}

function CardsTable({ rows }: { rows: PlayerRow[] }) {
  const { sorted, sortKey, sortDir, requestSort } = useSortableRows(
    rows,
    "yellowCards",
    "desc",
    rowSortValue
  );
  const { visible, showMore } = usePagedRows(sorted);

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 text-center">#</TableHead>
              <SortableTh
                label="Joueur"
                column="player"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
              />
              <SortableTh
                label="Équipe"
                column="team"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                className="hidden sm:table-cell"
              />
              <SortableTh
                label="Jaunes"
                column="yellowCards"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="text-center"
              />
              <SortableTh
                label="2e j."
                column="secondYellows"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center sm:table-cell"
              />
              <SortableTh
                label="Rouges"
                column="redCards"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="text-center"
              />
              <SortableTh
                label="MJ"
                column="appearances"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={requestSort}
                preferDesc
                className="hidden text-center md:table-cell"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row, index) => {
              const {
                player,
                team,
                yellowCards,
                secondYellows,
                redCards,
                appearances,
              } = row;
              const directReds = Math.max(0, redCards - secondYellows);
              return (
                <TableRow key={player.id} className="content-auto">
                  <TableCell className="text-center font-display font-bold text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/joueurs/${player.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {playerDisplayName(player)}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground sm:hidden">
                      <TeamBadge team={team} size="sm" />
                      {team.shortName}
                      {secondYellows > 0 ? ` · ${secondYellows} 2e j.` : ""}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={team} size="sm" />
                      <span className="text-sm">{team.shortName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-display text-lg font-bold tabular-nums text-draw">
                    {yellowCards}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums sm:table-cell">
                    {secondYellows}
                  </TableCell>
                  <TableCell className="text-center font-display tabular-nums text-loss">
                    {directReds}
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums text-muted-foreground md:table-cell">
                    {appearances}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {showMore}
    </div>
  );
}
