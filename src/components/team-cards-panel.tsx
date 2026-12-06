function fmtAvg(n: number) {
  return n.toLocaleString("fr-BE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/** Cartons en chiffres — sans donut ni faux filtre compétition. */
export function TeamCardsPanel({
  yellow,
  red,
  played,
}: {
  yellow: number;
  red: number;
  played: number;
}) {
  const yAvg = played ? yellow / played : 0;
  const rAvg = played ? red / played : 0;

  return (
    <div className="grid grid-cols-2 gap-4 text-center">
      <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-4">
        <p className="font-display text-4xl font-extrabold tabular-nums text-draw">
          {yellow}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Jaunes</p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {fmtAvg(yAvg)} / match
        </p>
      </div>
      <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-4">
        <p className="font-display text-4xl font-extrabold tabular-nums text-loss">
          {red}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Rouges</p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {fmtAvg(rAvg)} / match
        </p>
      </div>
    </div>
  );
}
