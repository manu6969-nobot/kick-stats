import Link from "next/link";
import type { StandingRow } from "@/data/types";
import { getTeam } from "@/lib/stats";
import { FormDots } from "@/components/form-dots";
import { TeamBadge } from "@/components/team-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export function StandingsTable({
  rows,
  highlightTeamId,
  compact = false,
  /** Nombre de places en zone de descente (P2). 0 = désactivé (ex. aperçu home). */
  relegationSpots = 3,
  /** Marque le 2e comme qualifié pour le tour final. */
  markTourFinal = false,
  /** Clubs déjà vainqueurs d’une tranche terminée. */
  periodWinnerIds = [],
  /** Sur un classement de tranche : vainqueur ou tête provisoire. */
  markPeriodLeader = false,
  winnerTeamId = null,
  /** Garde la colonne des victoires visible sur mobile (départage de tranche). */
  showWinsOnMobile = false,
}: {
  rows: StandingRow[];
  highlightTeamId?: string;
  compact?: boolean;
  relegationSpots?: number;
  markTourFinal?: boolean;
  periodWinnerIds?: string[];
  markPeriodLeader?: boolean;
  winnerTeamId?: string | null;
  showWinsOnMobile?: boolean;
}) {
  const spots = compact ? 0 : relegationSpots;
  const winnerIds = new Set(periodWinnerIds);
  return (
    <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10 text-center">#</TableHead>
            <TableHead>Équipe</TableHead>
            <TableHead className="text-center">J</TableHead>
            {!compact && (
              <>
                <TableHead
                  className={cn(
                    "text-center",
                    !showWinsOnMobile && "hidden sm:table-cell"
                  )}
                >
                  G
                </TableHead>
                <TableHead className="hidden text-center sm:table-cell">N</TableHead>
                <TableHead className="hidden text-center sm:table-cell">P</TableHead>
              </>
            )}
            <TableHead className="text-center">BP</TableHead>
            <TableHead className="text-center">BC</TableHead>
            <TableHead className="text-center">Diff</TableHead>
            <TableHead className="text-center font-bold">Pts</TableHead>
            {!compact && (
              <TableHead className="hidden text-center lg:table-cell">Forme</TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const team = getTeam(row.teamId)!;
            const rank = index + 1;
            const leader = rank === 1;
            const tourFinal = markTourFinal && rank === 2;
            const periodWinner = winnerTeamId === row.teamId;
            const periodLeader = markPeriodLeader && leader && !periodWinner;
            const trancheWinner = winnerIds.has(row.teamId) || periodWinner;
            const relegationZone =
              spots > 0 && rows.length >= spots && rank > rows.length - spots;
            const markTitle = relegationZone
              ? "Zone de descente en P2"
              : periodWinner
                ? "Vainqueur de la tranche"
                : tourFinal
                  ? "2e, qualifié pour le tour final"
                  : leader && markTourFinal
                    ? "1er, champion et montée en D3"
                    : periodLeader
                      ? "En tête de la tranche"
                      : undefined;
            return (
              <TableRow
                key={row.teamId}
                className={cn(
                  highlightTeamId === row.teamId && "bg-primary/5",
                  (leader && !markPeriodLeader) || periodWinner
                    ? "border-l-4 border-l-win"
                    : undefined,
                  tourFinal && "border-l-4 border-l-score",
                  periodLeader && "border-l-4 border-l-pitch",
                  relegationZone && "border-l-4 border-l-loss"
                )}
                style={
                  (leader && !markPeriodLeader) || periodWinner
                    ? {
                        backgroundColor:
                          "color-mix(in srgb, var(--win) 22%, transparent)",
                      }
                    : tourFinal
                      ? {
                          backgroundColor:
                            "color-mix(in srgb, var(--score) 22%, transparent)",
                        }
                      : periodLeader
                        ? {
                            backgroundColor:
                              "color-mix(in srgb, var(--pitch) 14%, transparent)",
                          }
                        : relegationZone
                          ? {
                              backgroundColor:
                                "color-mix(in srgb, var(--loss) 28%, transparent)",
                            }
                          : undefined
                }
              >
                <TableCell
                  className={cn(
                    "text-center font-display font-bold text-muted-foreground",
                    ((leader && !markPeriodLeader) || periodWinner) && "text-win",
                    tourFinal && "text-score",
                    periodLeader && "text-pitch",
                    relegationZone && "text-loss"
                  )}
                  title={markTitle}
                >
                  {rank}
                </TableCell>
                <TableCell>
                  <Link
                    href={`/equipes/${team.id}`}
                    className={cn(
                      "flex flex-wrap items-center gap-2.5 font-medium hover:text-primary",
                      ((leader && !markPeriodLeader) || periodWinner) &&
                        "text-win",
                      tourFinal && "text-foreground",
                      relegationZone && "text-loss"
                    )}
                  >
                    <TeamBadge team={team} size="sm" />
                    <span className="hidden sm:inline">{team.name}</span>
                    <span className="sm:hidden">{team.shortName}</span>
                    {trancheWinner && (
                      <span className="rounded-full bg-pitch/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-pitch">
                        Tranche
                      </span>
                    )}
                    {tourFinal && (
                      <span className="rounded-full bg-score/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-score">
                        Tour final
                      </span>
                    )}
                  </Link>
                </TableCell>
                <TableCell className="text-center tabular-nums">{row.played}</TableCell>
                {!compact && (
                  <>
                    <TableCell
                      className={cn(
                        "text-center tabular-nums",
                        !showWinsOnMobile && "hidden sm:table-cell"
                      )}
                    >
                      {row.won}
                    </TableCell>
                    <TableCell className="hidden text-center tabular-nums sm:table-cell">
                      {row.drawn}
                    </TableCell>
                    <TableCell className="hidden text-center tabular-nums sm:table-cell">
                      {row.lost}
                    </TableCell>
                  </>
                )}
                <TableCell className="text-center tabular-nums">
                  {row.goalsFor}
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  {row.goalsAgainst}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-center tabular-nums font-medium",
                    row.goalDiff > 0 && "text-win",
                    row.goalDiff < 0 && "text-loss"
                  )}
                >
                  {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-center font-display text-base font-bold tabular-nums",
                    ((leader && !markPeriodLeader) || periodWinner) && "text-win",
                    tourFinal && "text-score",
                    relegationZone && "text-loss"
                  )}
                >
                  {row.points}
                </TableCell>
                {!compact && (
                  <TableCell className="hidden lg:table-cell">
                    <div className="flex justify-center">
                      <FormDots form={row.form} />
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
