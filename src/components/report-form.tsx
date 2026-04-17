"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upsertDailyReport, type ReportInput } from "@/app/actions/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

const NUM_FIELDS: {
  key: keyof Omit<ReportInput, "report_date" | "notes" | "premium_total">;
  label: string;
  hint?: string;
}[] = [
  { key: "leads_contacted", label: "Leads contactados", hint: "Cuántos toqué hoy" },
  { key: "leads_answered", label: "Contestaron" },
  { key: "appointments_set", label: "Agendados" },
  { key: "presentations_done", label: "Presentaciones" },
  { key: "closings", label: "Cierres" },
];

export function ReportForm({
  date,
  initial,
}: {
  date: string;
  initial?: Partial<ReportInput> | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<
    { type: "ok" | "err"; msg: string } | null
  >(null);

  const [values, setValues] = useState<ReportInput>({
    report_date: date,
    leads_contacted: initial?.leads_contacted ?? 0,
    leads_answered: initial?.leads_answered ?? 0,
    appointments_set: initial?.appointments_set ?? 0,
    presentations_done: initial?.presentations_done ?? 0,
    closings: initial?.closings ?? 0,
    premium_total: initial?.premium_total ?? 0,
    notes: initial?.notes ?? "",
  });

  function update<K extends keyof ReportInput>(k: K, v: ReportInput[K]) {
    setValues((prev) => ({ ...prev, [k]: v }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const res = await upsertDailyReport(values);
      if (!res.ok) {
        setStatus({ type: "err", msg: res.error ?? "Error al guardar." });
        return;
      }
      setStatus({ type: "ok", msg: "Guardado. Buen trabajo." });
      router.refresh();
    });
  }

  const isEdit = Boolean(
    initial && (initial.leads_contacted || initial.closings || initial.premium_total)
  );

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {NUM_FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={f.key}>{f.label}</Label>
            <Input
              id={f.key}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              className="num h-12 text-lg"
              value={values[f.key] as number}
              onChange={(e) => update(f.key, Number(e.target.value) as never)}
            />
            {f.hint ? <p className="text-[11px] text-muted-foreground">{f.hint}</p> : null}
          </div>
        ))}
        <div className="space-y-1.5">
          <Label htmlFor="premium_total">Prima total vendida (USD)</Label>
          <Input
            id="premium_total"
            type="number"
            inputMode="decimal"
            min={0}
            step={0.01}
            className="num h-12 text-lg"
            value={values.premium_total}
            onChange={(e) => update("premium_total", Number(e.target.value))}
          />
          <p className="text-[11px] text-muted-foreground">
            Suma de la prima anualizada de los cierres del día
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notas (opcional)</Label>
        <Textarea
          id="notes"
          rows={3}
          value={values.notes ?? ""}
          onChange={(e) => update("notes", e.target.value)}
          placeholder="Obstáculos, wins, contexto para tu admin..."
        />
      </div>

      {status ? (
        <div
          className={
            status.type === "ok"
              ? "flex items-center gap-2 rounded-md border border-good/30 bg-good/5 p-3 text-sm text-good"
              : "rounded-md border border-bad/30 bg-bad/5 p-3 text-sm text-bad"
          }
        >
          {status.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : null}
          {status.msg}
        </div>
      ) : null}

      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? "Guardando..." : isEdit ? "Actualizar reporte" : "Reportar hoy"}
      </Button>
    </form>
  );
}
