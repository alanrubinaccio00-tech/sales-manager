"use client";

import { useState, useTransition } from "react";
import { upsertWeeklyAudit } from "@/app/actions/audits";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { fmtMoney, fmtNum, discrepancy } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import { AlertTriangle, Check } from "lucide-react";
import type { FunnelTotals } from "@/lib/types";

type CrmFields = {
  crm_leads_contacted: number | null;
  crm_leads_answered: number | null;
  crm_appointments: number | null;
  crm_presentations: number | null;
  crm_closings: number | null;
  crm_premium_total: number | null;
  admin_notes?: string | null;
};

export function AuditRow({
  agentId,
  agentName,
  weekStart,
  reported,
  audit,
}: {
  agentId: string;
  agentName: string;
  weekStart: string;
  reported: FunnelTotals;
  audit: CrmFields | null;
}) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [values, setValues] = useState<CrmFields>({
    crm_leads_contacted: audit?.crm_leads_contacted ?? null,
    crm_leads_answered: audit?.crm_leads_answered ?? null,
    crm_appointments: audit?.crm_appointments ?? null,
    crm_presentations: audit?.crm_presentations ?? null,
    crm_closings: audit?.crm_closings ?? null,
    crm_premium_total: audit?.crm_premium_total ?? null,
    admin_notes: audit?.admin_notes ?? "",
  });

  const comparisons: {
    key: keyof CrmFields;
    label: string;
    reported: number;
    isMoney?: boolean;
  }[] = [
    { key: "crm_leads_contacted", label: "Contactos", reported: reported.leads_contacted },
    { key: "crm_leads_answered", label: "Contestaron", reported: reported.leads_answered },
    { key: "crm_appointments", label: "Agendados", reported: reported.appointments_set },
    { key: "crm_presentations", label: "Presentaciones", reported: reported.presentations_done },
    { key: "crm_closings", label: "Cierres", reported: reported.closings },
    {
      key: "crm_premium_total",
      label: "Prima",
      reported: reported.premium_total,
      isMoney: true,
    },
  ];

  let flagged = 0;
  const discs = comparisons.map((c) => {
    const crm = values[c.key] as number | null;
    const d = discrepancy(c.reported, crm);
    if (d !== null && d > 0.2) flagged++;
    return d;
  });

  const isRedFlag = flagged >= 2;

  function set<K extends keyof CrmFields>(k: K, v: CrmFields[K]) {
    setValues((p) => ({ ...p, [k]: v }));
    setSaved(false);
  }

  function onSave() {
    setSaved(false);
    startTransition(async () => {
      const res = await upsertWeeklyAudit({
        agent_id: agentId,
        week_start: weekStart,
        crm_leads_contacted: values.crm_leads_contacted ?? null,
        crm_leads_answered: values.crm_leads_answered ?? null,
        crm_appointments: values.crm_appointments ?? null,
        crm_presentations: values.crm_presentations ?? null,
        crm_closings: values.crm_closings ?? null,
        crm_premium_total: values.crm_premium_total ?? null,
        admin_notes: values.admin_notes ?? null,
      });
      if (res.ok) setSaved(true);
    });
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-card p-4",
        isRedFlag && "border-bad/60"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="font-medium">{agentName}</h3>
          {isRedFlag ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-bad/40 bg-bad/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-bad">
              <AlertTriangle className="h-3 w-3" /> Flag
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {saved ? (
            <span className="inline-flex items-center gap-1 text-xs text-good">
              <Check className="h-3 w-3" /> Guardado
            </span>
          ) : null}
          <Button size="sm" onClick={onSave} disabled={pending}>
            {pending ? "Guardando..." : "Guardar CRM"}
          </Button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        {comparisons.map((c, i) => {
          const d = discs[i];
          const over20 = d !== null && d > 0.2;
          return (
            <div
              key={c.key}
              className={cn(
                "rounded-md border border-border/40 bg-background/40 p-3",
                over20 && "border-bad/50"
              )}
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-muted-foreground">
                <span>{c.label}</span>
                <span className={cn("num", over20 && "text-bad")}>
                  {d === null ? "—" : `${(d * 100).toFixed(0)}%`}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-muted-foreground">Reportó</div>
                  <div className="num text-sm">
                    {c.isMoney ? fmtMoney(c.reported) : fmtNum(c.reported)}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="text-[10px] text-muted-foreground">CRM</div>
                  <Input
                    type="number"
                    min={0}
                    step={c.isMoney ? 0.01 : 1}
                    className="num mt-1 h-8 text-sm"
                    value={values[c.key] === null ? "" : String(values[c.key])}
                    onChange={(e) =>
                      set(
                        c.key,
                        e.target.value === "" ? null : Number(e.target.value)
                      )
                    }
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
