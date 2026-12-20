"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  clearReturningBack,
  markReturningBack,
  returningBack,
  scrollStorageKey,
} from "@/lib/nav-memory";

function currentKey() {
  return scrollStorageKey(window.location.pathname, window.location.search);
}

function saveScroll() {
  try {
    sessionStorage.setItem(currentKey(), String(Math.round(window.scrollY)));
  } catch {
    /* private mode */
  }
}

function readScroll(key: string) {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw == null) return null;
    const y = Number(raw);
    return Number.isFinite(y) ? y : null;
  } catch {
    return null;
  }
}

/** Garde la position de lecture quand on revient sur une page. */
export function ScrollMemory() {
  const pathname = usePathname();

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("a[href]")) saveScroll();
    };
    const onPop = () => {
      markReturningBack();
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pagehide", saveScroll);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", saveScroll);
    };
  }, []);

  useEffect(() => {
    if (!returningBack) return;
    const y = readScroll(currentKey());
    if (y == null) {
      clearReturningBack();
      return;
    }
    const restore = () => window.scrollTo(0, y);
    restore();
    const early = window.setTimeout(restore, 40);
    const late = window.setTimeout(() => {
      restore();
      clearReturningBack();
    }, 280);
    return () => {
      window.clearTimeout(early);
      window.clearTimeout(late);
    };
  }, [pathname]);

  return null;
}
