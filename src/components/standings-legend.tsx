export function StandingsLegend() {
  return (
    <aside
      className="rounded-xl border border-border/80 bg-card px-4 py-4 text-sm text-muted-foreground shadow-sm sm:px-5"
      aria-label="Montée, tour final et descente"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pitch">
        Montée, tour final et descente
      </p>
      <ul className="mt-3 space-y-2 leading-relaxed">
        <li>
          <span className="font-medium text-win">1er</span>
          {" — "}
          champion, monte en D3 amateurs.
        </li>
        <li>
          <span className="font-medium text-score">2e</span>
          {" — "}
          tour final. Le vainqueur du tour final monte aussi en D3.
        </li>
        <li>
          <span className="font-medium text-foreground">Tranches</span>
          {" — "}
          le vainqueur de chaque tranche de 10 matchs joue le tour final. Si
          c’est déjà le 1er, le 2e ou un autre vainqueur de tranche, le suivant
          au classement général prend la place.
        </li>
        <li>
          <span className="font-medium text-loss">3 derniers</span>
          {" — "}
          descente en P2. Un ou deux clubs de plus peuvent descendre si des
          équipes luxembourgeoises quittent la D3.
        </li>
      </ul>
    </aside>
  );
}
