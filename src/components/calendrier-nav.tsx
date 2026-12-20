"use client";

import { useEffect, useRef } from "react";
import { returningBack } from "@/lib/nav-memory";
import { cn } from "@/lib/utils";

type Props = {
  days: number[];
  liveDay: number | null;
};

/**
 * Chips de journées : met en avant la journée live et y scrolle
 * à l’ouverture si l’URL n’a pas déjà un #jN.
 */
export function CalendrierNav({ days, liveDay }: Props) {
  const scrolled = useRef(false);

  useEffect(() => {
    if (scrolled.current || liveDay == null) return;
    if (typeof window === "undefined") return;
    // Un retour arrière doit retrouver la journée quittée, pas la journée live.
    if (returningBack) {
      scrolled.current = true;
      return;
    }

    const hash = window.location.hash.replace(/^#/, "");
    if (/^j\d+$/.test(hash)) {
      scrolled.current = true;
      return;
    }

    const el = document.getElementById(`j${liveDay}`);
    if (!el) return;
    scrolled.current = true;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [liveDay]);

  return (
    <nav
      aria-label="Aller à une journée"
      className="scroll-fade-x scrollbar-none sticky top-[4.25rem] z-30 -mx-4 mb-8 flex gap-1.5 overflow-x-auto bg-background/95 px-4 py-2 backdrop-blur-md sm:mx-0 sm:flex-wrap sm:overflow-visible sm:rounded-lg sm:border sm:border-border/70 sm:px-3"
    >
      {days.map((day) => {
        const isLive = liveDay === day;
        return (
          <a
            key={day}
            href={`#j${day}`}
            aria-current={isLive ? "true" : undefined}
            className={cn(
              "flex h-10 min-w-10 shrink-0 items-center justify-center rounded-md border px-2.5 text-sm font-semibold tabular-nums transition sm:h-8 sm:min-w-8 sm:text-xs",
              isLive
                ? "border-pitch bg-pitch text-pitch-foreground shadow-sm"
                : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            {isLive ? (
              <span className="px-0.5">
                J{day}
                <span className="ml-1 hidden font-medium normal-case tracking-normal sm:inline">
                  · live
                </span>
              </span>
            ) : (
              day
            )}
          </a>
        );
      })}
    </nav>
  );
}
