"use client";

import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { markReturningBack } from "@/lib/nav-memory";

/** Retour à la page précédente, sur toutes les pages sauf l'accueil. */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) {
          markReturningBack();
          router.back();
        } else router.push("/");
      }}
      className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-sm font-medium text-pitch hover:underline sm:min-h-9"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Retour
    </button>
  );
}
