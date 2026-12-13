"use client";

import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormDots } from "@/components/form-dots";
import { TeamBadge } from "@/components/team-badge";
import type {
  ClubCompareEntry,
  CompareMode,
  PlayerCompareEntry,
  PlayerRecentMatch,
  SlimFinishedMatch,
} from "@/lib/compare";
import { summarizeClubH2H } from "@/lib/compare";
import { formatDate, getTeam } from "@/lib/stats";
import { cn } from "@/lib/utils";

type MetricBetter = "higher" | "lower" | "neutral";

type MetricRow = {
  label: string;
  a: number | string | null;
  b: number | string | null;
  /** Valeur numérique pour la barre / le vainqueur (null = pas de comparaison). */
  aNum?: number | null;
  bNum?: number | null;
  better?: MetricBetter;
  format?: (n: number) => string;
};

function fmt1(n: number) {
  return n.toLocaleString("fr-BE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function fmtInt(n: number) {
  return n.toLocaleString("fr-BE");
}

function parseMode(raw: string | null): CompareMode {
  return raw === "joueurs" ? "joueurs" : "clubs";
}

function MetricCompareRow({ row }: { row: MetricRow }) {
  const better = row.better ?? "higher";
  const aNum = row.aNum ?? (typeof row.a === "number" ? row.a : null);
  const bNum = row.bNum ?? (typeof row.b === "number" ? row.b : null);
  const format =
    row.format ??
    ((n: number) =>
      Number.isInteger(n) ? fmtInt(n) : fmt1(n));

  const aLabel =
    row.a == null
      ? "—"
      : typeof row.a === "number"
        ? format(row.a)
        : row.a;
  const bLabel =
    row.b == null
      ? "—"
      : typeof row.b === "number"
        ? format(row.b)
        : row.b;

  let winner: "a" | "b" | "tie" | "none" = "none";
  if (
    better !== "neutral" &&
    aNum != null &&
    bNum != null &&
    Number.isFinite(aNum) &&
    Number.isFinite(bNum)
  ) {
    if (Math.abs(aNum - bNum) < 1e-9) winner = "tie";
    else if (better === "higher") winner = aNum > bNum ? "a" : "b";
    else winner = aNum < bNum ? "a" : "b";
  }

  const max = Math.max(Math.abs(aNum ?? 0), Math.abs(bNum ?? 0), 0.01);
  const aPct =
    aNum == null ? 0 : Math.min(100, (Math.abs(aNum) / max) * 100);
  const bPct =
    bNum == null ? 0 : Math.min(100, (Math.abs(bNum) / max) * 100);

  return (
    <div className="space-y-2 border-b border-border/60 py-3 last:border-b-0">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {row.label}
      </p>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
        <p
          className={cn(
            "text-right font-display text-xl font-bold tabular-nums sm:text-2xl",
            winner === "a" && "text-win",
            winner === "b" && "text-muted-foreground",
            winner === "tie" && "text-foreground",
            winner === "none" && "text-foreground"
          )}
        >
          {aLabel}
        </p>
        <span className="text-xs text-muted-foreground">vs</span>
        <p
          className={cn(
            "text-left font-display text-xl font-bold tabular-nums sm:text-2xl",
            winner === "b" && "text-win",
            winner === "a" && "text-muted-foreground",
            winner === "tie" && "text-foreground",
            winner === "none" && "text-foreground"
          )}
        >
          {bLabel}
        </p>
      </div>
      {better !== "neutral" && (aNum != null || bNum != null) && (
        <div className="grid grid-cols-2 gap-2">
          <div className="flex justify-end">
            <div className="h-2 w-full max-w-[12rem] overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "ml-auto h-full rounded-full",
                  winner === "a" ? "bg-pitch" : "bg-pitch/40"
                )}
                style={{ width: `${aPct}%` }}
              />
            </div>
          </div>
          <div className="h-2 w-full max-w-[12rem] overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full",
                winner === "b" ? "bg-pitch" : "bg-pitch/40"
              )}
              style={{ width: `${bPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function clubMetrics(a: ClubCompareEntry, b: ClubCompareEntry): MetricRow[] {
  return [
    { label: "Classement", a: a.rank, b: b.rank, better: "lower" },
    { label: "Points", a: a.points, b: b.points, better: "higher" },
    {
      label: "Pts / match",
      a: a.pointsPerGame,
      b: b.pointsPerGame,
      better: "higher",
      format: fmt1,
    },
    { label: "Matchs", a: a.played, b: b.played, better: "neutral" },
    { label: "Victoires", a: a.won, b: b.won, better: "higher" },
    { label: "Nuls", a: a.drawn, b: b.drawn, better: "neutral" },
    { label: "Défaites", a: a.lost, b: b.lost, better: "lower" },
    { label: "Buts pour", a: a.goalsFor, b: b.goalsFor, better: "higher" },
    {
      label: "Buts contre",
      a: a.goalsAgainst,
      b: b.goalsAgainst,
      better: "lower",
    },
    { label: "Différence", a: a.goalDiff, b: b.goalDiff, better: "higher" },
    {
      label: "BP / match",
      a: a.goalsPerGame,
      b: b.goalsPerGame,
      better: "higher",
      format: fmt1,
    },
    {
      label: "BC / match",
      a: a.concededPerGame,
      b: b.concededPerGame,
      better: "lower",
      format: fmt1,
    },
    {
      label: "Clean sheets",
      a: a.cleanSheets,
      b: b.cleanSheets,
      better: "higher",
    },
    {
      label: "Sans marquer",
      a: a.failedToScore,
      b: b.failedToScore,
      better: "lower",
    },
    {
      label: "Cartons jaunes",
      a: a.yellowCards,
      b: b.yellowCards,
      better: "lower",
    },
    {
      label: "Cartons rouges",
      a: a.redCards,
      b: b.redCards,
      better: "lower",
    },
  ];
}

function playerMetrics(
  a: PlayerCompareEntry,
  b: PlayerCompareEntry
): MetricRow[] {
  return [
    { label: "Matchs", a: a.appearances, b: b.appearances, better: "higher" },
    { label: "Titulaire", a: a.starts, b: b.starts, better: "higher" },
    { label: "Entrées", a: a.subsIn, b: b.subsIn, better: "neutral" },
    { label: "Minutes", a: a.minutes, b: b.minutes, better: "higher" },
    {
      label: "Moy. min / match",
      a: a.avgMinutes,
      b: b.avgMinutes,
      better: "higher",
    },
    { label: "Buts", a: a.goals, b: b.goals, better: "higher" },
    {
      label: "Pénaltys",
      a: a.penalties,
      b: b.penalties,
      better: "higher",
    },
    {
      label: "Buts / match",
      a: a.goalsPerMatch,
      b: b.goalsPerMatch,
      better: "higher",
      format: fmt1,
    },
    {
      label: "Min / but",
      a: a.minutesPerGoal,
      b: b.minutesPerGoal,
      aNum: a.minutesPerGoal,
      bNum: b.minutesPerGoal,
      better: "lower",
      format: (n) => `${Math.round(n)}′`,
    },
    ...(a.assists > 0 || b.assists > 0
      ? [
          {
            label: "Passes D.",
            a: a.assists,
            b: b.assists,
            better: "higher" as const,
          },
        ]
      : []),
    {
      label: "Jaunes",
      a: a.yellowCards,
      b: b.yellowCards,
      better: "lower",
    },
    {
      label: "2e jaunes",
      a: a.secondYellows,
      b: b.secondYellows,
      better: "lower",
    },
    {
      label: "Rouges directs",
      a: a.redDirect,
      b: b.redDirect,
      better: "lower",
    },
  ];
}

const selectClass =
  "h-11 w-full rounded-lg border border-border/80 bg-background px-3 text-sm outline-none transition focus:border-pitch focus:ring-2 focus:ring-pitch/20";

function resultTone(result: "W" | "D" | "L") {
  if (result === "W") return "bg-win text-white";
  if (result === "L") return "bg-loss text-white";
  return "bg-draw text-white";
}

function ClubH2HPanel({
  aId,
  bId,
  aName,
  bName,
  finishedMatches,
}: {
  aId: string;
  bId: string;
  aName: string;
  bName: string;
  finishedMatches: SlimFinishedMatch[];
}) {
  const h2h = summarizeClubH2H(aId, bId, finishedMatches);
  const homeTeam = getTeam(aId);
  const awayTeam = getTeam(bId);

  return (
    <section className="space-y-4">
      <div>
        <h3 className="font-display text-xl font-bold">Face-à-face</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Historique de la saison entre {aName} et {bName}.
        </p>
      </div>

      {h2h.played === 0 ? (
        <p className="rounded-xl border border-dashed border-border/80 bg-muted/30 px-4 py-6 text-center text-sm text-muted-foreground">
          Aucune confrontation terminée cette saison.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl border border-border/80 bg-card px-3 py-4 text-center shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Victoires {homeTeam?.shortName ?? "A"}
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-win tabular-nums">
                {h2h.aWins}
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card px-3 py-4 text-center shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Nuls
              </p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                {h2h.draws}
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card px-3 py-4 text-center shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Victoires {awayTeam?.shortName ?? "B"}
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-win tabular-nums">
                {h2h.bWins}
              </p>
            </div>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            Buts :{" "}
            <span className="font-display font-bold text-foreground tabular-nums">
              {h2h.aGoals}
            </span>
            <span className="mx-1.5">–</span>
            <span className="font-display font-bold text-foreground tabular-nums">
              {h2h.bGoals}
            </span>
            <span className="ml-2">
              sur {h2h.played} match{h2h.played > 1 ? "s" : ""}
            </span>
          </p>

          <ul className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
            {h2h.meetings.map((m) => {
              const home = getTeam(m.homeTeamId);
              const away = getTeam(m.awayTeamId);
              return (
                <li key={m.id}>
                  <Link
                    href={`/matchs/${m.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition hover:bg-muted/40"
                  >
                    <span className="text-xs text-muted-foreground">
                      J{m.matchday} · {formatDate(m.date)}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center justify-center gap-2 font-medium">
                      <span className="truncate text-right">
                        {home?.shortName ?? m.homeTeamId}
                      </span>
                      <span className="font-display text-lg font-bold tabular-nums">
                        {m.homeScore}–{m.awayScore}
                      </span>
                      <span className="truncate text-left">
                        {away?.shortName ?? m.awayTeamId}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function PlayerRecentColumn({
  player,
  recent,
}: {
  player: PlayerCompareEntry;
  recent: PlayerRecentMatch[];
}) {
  return (
    <div className="space-y-3">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {player.name}
      </p>
      {recent.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-sm text-muted-foreground">
          Aucun match récent.
        </p>
      ) : (
        <ul className="space-y-2">
          {recent.map((row) => (
            <li key={`${player.id}-${row.matchId}`}>
              <Link
                href={`/matchs/${row.matchId}`}
                className="block rounded-lg border border-border/70 bg-card px-3 py-2.5 shadow-sm transition hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    J{row.matchday}
                  </span>
                  <span
                    className={cn(
                      "flex h-5 min-w-5 items-center justify-center rounded-sm px-1 text-[10px] font-bold",
                      resultTone(row.result)
                    )}
                  >
                    {row.result === "W" ? "V" : row.result === "D" ? "N" : "D"}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-medium">
                  {row.home ? "vs" : "@"} {row.opponentShort}{" "}
                  <span className="tabular-nums text-muted-foreground">
                    {row.teamGoals}–{row.oppGoals}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {row.minutes}′
                  {row.started ? " · Tit." : " · Entr."}
                  {row.goals > 0 ? ` · ${row.goals} but${row.goals > 1 ? "s" : ""}` : ""}
                  {row.yellowCards > 0 ? ` · ${row.yellowCards}J` : ""}
                  {row.redCards > 0 ? ` · ${row.redCards}R` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CompareTool({
  clubs,
  joueurs,
  finishedMatches,
}: {
  clubs: ClubCompareEntry[];
  joueurs: PlayerCompareEntry[];
  finishedMatches: SlimFinishedMatch[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const mode = parseMode(searchParams.get("type"));
  const aId = searchParams.get("a") ?? "";
  const bId = searchParams.get("b") ?? "";

  const playerA = joueurs.find((p) => p.id === aId);
  const playerB = joueurs.find((p) => p.id === bId);

  // Filtres club (mode joueurs) : URL `ca`/`cb`, sinon déduits du joueur choisi.
  const clubFilterA =
    searchParams.get("ca") ||
    (mode === "joueurs" ? playerA?.teamId ?? "" : "");
  const clubFilterB =
    searchParams.get("cb") ||
    (mode === "joueurs" ? playerB?.teamId ?? "" : "");

  const clubsByName = [...clubs].sort((a, b) =>
    a.name.localeCompare(b.name, "fr")
  );

  function update(next: {
    type?: CompareMode;
    a?: string;
    b?: string;
    ca?: string;
    cb?: string;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    const type = next.type ?? mode;
    if (type === "clubs") params.delete("type");
    else params.set("type", type);

    if (next.type && next.type !== mode) {
      params.delete("a");
      params.delete("b");
      params.delete("ca");
      params.delete("cb");
    } else {
      let a = next.a !== undefined ? next.a : aId;
      let b = next.b !== undefined ? next.b : bId;
      let ca =
        next.ca !== undefined
          ? next.ca
          : params.get("ca") || clubFilterA;
      let cb =
        next.cb !== undefined
          ? next.cb
          : params.get("cb") || clubFilterB;

      // Changer / vider le club A/B retire le joueur s’il ne correspond plus.
      if (next.ca !== undefined) {
        const current = joueurs.find((p) => p.id === a);
        if (!next.ca || (current && current.teamId !== next.ca)) a = "";
      }
      if (next.cb !== undefined) {
        const current = joueurs.find((p) => p.id === b);
        if (!next.cb || (current && current.teamId !== next.cb)) b = "";
      }

      // Joueur choisi → synchronise le filtre club.
      if (next.a !== undefined && next.a) {
        const p = joueurs.find((x) => x.id === next.a);
        if (p) ca = p.teamId;
      }
      if (next.b !== undefined && next.b) {
        const p = joueurs.find((x) => x.id === next.b);
        if (p) cb = p.teamId;
      }

      if (a) params.set("a", a);
      else params.delete("a");
      if (b) params.set("b", b);
      else params.delete("b");

      if (type === "joueurs") {
        if (ca) params.set("ca", ca);
        else params.delete("ca");
        if (cb) params.set("cb", cb);
        else params.delete("cb");
      } else {
        params.delete("ca");
        params.delete("cb");
      }
    }

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const clubA = clubs.find((c) => c.id === aId);
  const clubB = clubs.find((c) => c.id === bId);

  const ready =
    mode === "clubs"
      ? Boolean(clubA && clubB && clubA.id !== clubB.id)
      : Boolean(playerA && playerB && playerA.id !== playerB.id);

  const metrics =
    mode === "clubs" && clubA && clubB
      ? clubMetrics(clubA, clubB)
      : mode === "joueurs" && playerA && playerB
        ? playerMetrics(playerA, playerB)
        : [];

  // Club d’abord : sans filtre club, la liste joueurs reste vide.
  const joueursASorted = clubFilterA
    ? joueurs
        .filter((p) => p.teamId === clubFilterA)
        .sort((a, b) => a.name.localeCompare(b.name, "fr"))
    : [];
  const joueursBSorted = clubFilterB
    ? joueurs
        .filter((p) => p.teamId === clubFilterB)
        .sort((a, b) => a.name.localeCompare(b.name, "fr"))
    : [];

  return (
    <div className="space-y-8">
      <nav
        role="tablist"
        aria-label="Type de comparaison"
        className="flex gap-1 rounded-lg border border-border/70 bg-muted/80 p-1"
      >
        {(
          [
            { id: "clubs" as const, label: "2 clubs" },
            { id: "joueurs" as const, label: "2 joueurs" },
          ] as const
        ).map((item) => {
          const selected = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => update({ type: item.id })}
              className={cn(
                "min-h-11 flex-1 rounded-md px-3 py-2 text-sm font-medium transition sm:min-h-0 sm:py-1.5",
                selected
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {mode === "clubs" ? (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Club A
            </span>
            <select
              className={selectClass}
              value={aId}
              onChange={(e) => update({ a: e.target.value })}
              aria-label="Choisir le club A"
            >
              <option value="">Choisir un club…</option>
              {clubs.map((opt) => (
                <option key={opt.id} value={opt.id} disabled={opt.id === bId}>
                  {opt.rank}. {opt.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => update({ a: bId, b: aId })}
            disabled={!aId && !bId}
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition hover:border-pitch/40 hover:text-foreground disabled:opacity-40"
            aria-label="Inverser A et B"
            title="Inverser"
          >
            <ArrowLeftRight className="size-4" />
          </button>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Club B
            </span>
            <select
              className={selectClass}
              value={bId}
              onChange={(e) => update({ b: e.target.value })}
              aria-label="Choisir le club B"
            >
              <option value="">Choisir un club…</option>
              {clubs.map((opt) => (
                <option key={opt.id} value={opt.id} disabled={opt.id === aId}>
                  {opt.rank}. {opt.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Club A
              </span>
              <select
                className={selectClass}
                value={clubFilterA}
                onChange={(e) => update({ ca: e.target.value })}
                aria-label="Filtrer le club du joueur A"
              >
                <option value="">Choisir un club…</option>
                {clubsByName.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Joueur A
              </span>
              <select
                className={selectClass}
                value={aId}
                onChange={(e) => update({ a: e.target.value })}
                aria-label="Choisir le joueur A"
                disabled={!clubFilterA}
              >
                <option value="">
                  {clubFilterA
                    ? "Choisir un joueur…"
                    : "Choisir un club d’abord…"}
                </option>
                {joueursASorted.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    disabled={opt.id === bId}
                  >
                    {opt.number ? `#${opt.number} ` : ""}
                    {opt.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              update({
                a: bId,
                b: aId,
                ca: clubFilterB,
                cb: clubFilterA,
              })
            }
            disabled={!aId && !bId && !clubFilterA && !clubFilterB}
            className="mx-auto flex h-11 w-11 items-center justify-center self-center rounded-lg border border-border/80 bg-card text-muted-foreground transition hover:border-pitch/40 hover:text-foreground disabled:opacity-40 sm:mb-1"
            aria-label="Inverser A et B"
            title="Inverser"
          >
            <ArrowLeftRight className="size-4" />
          </button>

          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Club B
              </span>
              <select
                className={selectClass}
                value={clubFilterB}
                onChange={(e) => update({ cb: e.target.value })}
                aria-label="Filtrer le club du joueur B"
              >
                <option value="">Choisir un club…</option>
                {clubsByName.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Joueur B
              </span>
              <select
                className={selectClass}
                value={bId}
                onChange={(e) => update({ b: e.target.value })}
                aria-label="Choisir le joueur B"
                disabled={!clubFilterB}
              >
                <option value="">
                  {clubFilterB
                    ? "Choisir un joueur…"
                    : "Choisir un club d’abord…"}
                </option>
                {joueursBSorted.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    disabled={opt.id === aId}
                  >
                    {opt.number ? `#${opt.number} ` : ""}
                    {opt.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {ready && mode === "clubs" && clubA && clubB && (
        <div className="animate-rise space-y-6">
          <div className="grid grid-cols-2 gap-3">
            {[clubA, clubB].map((club) => {
              const team = getTeam(club.id);
              return (
                <Link
                  key={club.id}
                  href={`/equipes/${club.id}`}
                  className="flex flex-col items-center gap-3 rounded-xl border border-border/80 bg-card p-4 text-center shadow-sm transition hover:border-primary/40 sm:p-5"
                >
                  {team && <TeamBadge team={team} size="lg" />}
                  <div>
                    <p className="font-display text-lg font-bold sm:text-xl">
                      {club.name}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {club.rank}
                      <sup>e</sup> · {club.points} pts
                    </p>
                  </div>
                  {club.form.length > 0 && <FormDots form={club.form} />}
                </Link>
              );
            })}
          </div>
          <ClubH2HPanel
            aId={clubA.id}
            bId={clubB.id}
            aName={clubA.shortName}
            bName={clubB.shortName}
            finishedMatches={finishedMatches}
          />

          <div className="rounded-xl border border-border/80 bg-card px-4 py-2 shadow-sm sm:px-6">
            {metrics.map((row) => (
              <MetricCompareRow key={row.label} row={row} />
            ))}
          </div>
        </div>
      )}

      {ready && mode === "joueurs" && playerA && playerB && (
        <div className="animate-rise space-y-6">
          <div className="grid grid-cols-2 gap-3">
            {[playerA, playerB].map((player) => {
              const team = getTeam(player.teamId);
              return (
                <Link
                  key={player.id}
                  href={`/joueurs/${player.id}`}
                  className="flex flex-col items-center gap-3 rounded-xl border border-border/80 bg-card p-4 text-center shadow-sm transition hover:border-primary/40 sm:p-5"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary font-display text-2xl font-bold text-primary-foreground">
                    {player.number || "—"}
                  </span>
                  <div>
                    <p className="font-display text-lg font-bold sm:text-xl">
                      {player.name}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {player.position}
                    </p>
                  </div>
                  {team && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <TeamBadge team={team} size="sm" />
                      {team.shortName}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <section className="space-y-4">
            <div>
              <h3 className="font-display text-xl font-bold">
                5 derniers matchs
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Minutes, buts et cartons — du plus récent au plus ancien.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <PlayerRecentColumn player={playerA} recent={playerA.recent} />
              <PlayerRecentColumn player={playerB} recent={playerB.recent} />
            </div>
          </section>

          <div className="rounded-xl border border-border/80 bg-card px-4 py-2 shadow-sm sm:px-6">
            {metrics.map((row) => (
              <MetricCompareRow key={row.label} row={row} />
            ))}
          </div>
        </div>
      )}

      {!ready && (
        <p className="rounded-xl border border-dashed border-border/80 bg-muted/30 px-5 py-10 text-center text-sm text-muted-foreground">
          {aId && bId && aId === bId
            ? "Choisissez deux entités différentes."
            : mode === "clubs"
              ? "Sélectionnez deux clubs pour comparer classement, buts et cartons."
              : "Choisissez d’abord un club de chaque côté, puis un joueur."}
        </p>
      )}
    </div>
  );
}
