"use client";

import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const STATS_CHAPTERS = [
  { id: "apercu", label: "Aperçu" },
  { id: "joueurs", label: "Joueurs" },
  { id: "clubs", label: "Clubs" },
  { id: "arbitres", label: "Arbitres" },
] as const;

export type StatsChapterId = (typeof STATS_CHAPTERS)[number]["id"];

function parseChapter(raw: string | null): StatsChapterId {
  if (raw && STATS_CHAPTERS.some((c) => c.id === raw)) {
    return raw as StatsChapterId;
  }
  return "apercu";
}

type Props = {
  chapters: Record<StatsChapterId, ReactNode>;
};

/**
 * Chapitres /stats : un panneau à la fois (plus de long scroll),
 * partageable via ?chapitre=.
 */
export function StatsChapters({ chapters }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = parseChapter(searchParams.get("chapitre"));

  function setChapter(id: StatsChapterId) {
    const params = new URLSearchParams(searchParams.toString());
    if (id === "apercu") params.delete("chapitre");
    else params.set("chapitre", id);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-8">
      <nav
        role="tablist"
        aria-label="Chapitres stats"
        className="scroll-fade-x scrollbar-none sticky top-[4.25rem] z-30 -mx-4 flex gap-1 overflow-x-auto bg-background/95 px-4 py-2 backdrop-blur-md sm:mx-0 sm:flex-wrap sm:overflow-visible sm:rounded-lg sm:border sm:border-border/70 sm:bg-muted/80 sm:p-1 sm:px-1"
      >
        {STATS_CHAPTERS.map((item) => {
          const selected = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              id={`tab-${item.id}`}
              aria-controls={`panel-${item.id}`}
              onClick={() => setChapter(item.id)}
              className={cn(
                "min-h-11 shrink-0 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition sm:min-h-0 sm:py-1.5",
                selected
                  ? "bg-primary text-primary-foreground shadow-sm sm:bg-background sm:text-foreground"
                  : "bg-muted/80 text-muted-foreground hover:text-foreground sm:bg-transparent"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {STATS_CHAPTERS.map((item) => {
        const selected = active === item.id;
        return (
          <div
            key={item.id}
            role="tabpanel"
            id={`panel-${item.id}`}
            aria-labelledby={`tab-${item.id}`}
            hidden={!selected}
            className={cn(selected && "animate-rise space-y-10")}
          >
            {selected ? chapters[item.id] : null}
          </div>
        );
      })}
    </div>
  );
}

/** Carte d’aperçu pour basculer vers un chapitre. */
export function StatsChapterCard({
  chapter,
  title,
  description,
  highlight,
  onSelect,
}: {
  chapter: Exclude<StatsChapterId, "apercu">;
  title: string;
  description: string;
  highlight?: string;
  onSelect?: (id: StatsChapterId) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function go() {
    if (onSelect) {
      onSelect(chapter);
      return;
    }
    router.replace(`${pathname}?chapitre=${chapter}`, { scroll: false });
  }

  return (
    <button
      type="button"
      onClick={go}
      className="flex w-full flex-col rounded-xl border border-border/80 bg-card px-5 py-5 text-left shadow-sm transition hover:border-primary/40 hover:bg-pitch/[0.03]"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pitch">
        Chapitre
      </p>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight">
        {title}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {highlight && (
        <p className="mt-4 font-display text-lg font-semibold text-foreground">
          {highlight}
        </p>
      )}
      <span className="mt-3 text-sm font-medium text-pitch">Voir →</span>
    </button>
  );
}
