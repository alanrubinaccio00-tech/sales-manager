import { cn } from "@/lib/utils";
import { computeRates, fmtNum, fmtRate, type FunnelRates } from "@/lib/metrics";
import type { FunnelTotals } from "@/lib/types";

const STEPS: {
  key: keyof FunnelTotals;
  label: string;
  rateBefore?: keyof FunnelRates;
  rateLabel?: string;
}[] = [
  { key: "leads_contacted", label: "Contactados" },
  {
    key: "leads_answered",
    label: "Contestaron",
    rateBefore: "response",
    rateLabel: "Respuesta",
  },
  {
    key: "appointments_set",
    label: "Agendados",
    rateBefore: "appointment",
    rateLabel: "Agendamiento",
  },
  {
    key: "presentations_done",
    label: "Presentaciones",
    rateBefore: "presentation",
    rateLabel: "Presentación",
  },
  {
    key: "closings",
    label: "Cierres",
    rateBefore: "closing",
    rateLabel: "Cierre",
  },
];

export function Funnel({
  totals,
  title,
  compact,
}: {
  totals: FunnelTotals;
  title?: string;
  compact?: boolean;
}) {
  const rates = computeRates(totals);
  const max = Math.max(
    totals.leads_contacted,
    totals.leads_answered,
    totals.appointments_set,
    totals.presentations_done,
    totals.closings,
    1
  );

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5">
      {title ? (
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium">{title}</h3>
          <div className="text-xs text-muted-foreground">
            Global: <span className="num text-foreground">{fmtRate(rates.overall, 1)}</span>
          </div>
        </div>
      ) : null}
      <div className={cn("space-y-2", compact && "space-y-1")}>
        {STEPS.map((s, i) => {
          const value = totals[s.key] as number;
          const width = Math.round((Number(value) / max) * 100);
          return (
            <div key={s.key}>
              {i > 0 && s.rateBefore ? (
                <div className="my-1 flex items-center gap-2 pl-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <span className="h-px flex-1 bg-border/60" />
                  <span>
                    {s.rateLabel}:{" "}
                    <span className="num text-foreground">{fmtRate(rates[s.rateBefore])}</span>
                  </span>
                </div>
              ) : null}
              <div className="flex items-center gap-3">
                <div className="w-32 text-xs text-muted-foreground">{s.label}</div>
                <div className="relative h-8 flex-1 overflow-hidden rounded-md bg-secondary/60">
                  <div
                    className="absolute inset-y-0 left-0 bg-primary/70 transition-all"
                    style={{ width: `${Math.max(width, 2)}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-between px-3">
                    <span className="num text-sm font-medium">{fmtNum(Number(value))}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
