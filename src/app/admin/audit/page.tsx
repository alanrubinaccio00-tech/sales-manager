import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getActiveAgents } from "@/lib/queries";
import {
  weekRangeNY,
  weekRangeFromMonday,
  lastNWeekStarts,
  prettyWeek,
} from "@/lib/dates";
import { sumReports } from "@/lib/metrics";
import { AuditRow } from "@/components/audit-row";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const currentWeek = weekRangeNY().monday;
  const weekStart = sp.week ?? currentWeek;
  const { monday, sunday } = weekRangeFromMonday(weekStart);

  const agents = await getActiveAgents(supabase);
  const [reportsRes, auditsRes] = await Promise.all([
    supabase
      .from("daily_reports")
      .select("*")
      .gte("report_date", monday)
      .lte("report_date", sunday),
    supabase.from("weekly_audits").select("*").eq("week_start", monday),
  ]);

  const reports = reportsRes.data ?? [];
  const audits = auditsRes.data ?? [];
  const auditByAgent = new Map(audits.map((a) => [a.agent_id, a]));
  const reportsByAgent = new Map<string, typeof reports>();
  for (const r of reports) {
    const list = reportsByAgent.get(r.agent_id) ?? [];
    list.push(r);
    reportsByAgent.set(r.agent_id, list);
  }

  const weekOptions = lastNWeekStarts(8);

  return (
    <div className="space-y-5 animate-fade-up">
      <header className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Auditoría · CRM vs Reporte
          </div>
          <h1 className="display mt-1 text-3xl">{prettyWeek(monday)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ingresa los datos reales del CRM. Agentes con {">20%"} de discrepancia
            en 2+ métricas salen marcados.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {weekOptions.map((w) => {
            const active = w === monday;
            return (
              <Link
                key={w}
                href={`/admin/audit?week=${w}`}
                className={
                  active
                    ? "rounded-md bg-accent px-3 py-1.5 text-xs"
                    : "rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                {prettyWeek(w)}
              </Link>
            );
          })}
        </div>
      </header>

      <div className="space-y-3">
        {agents.length === 0 ? (
          <div className="rounded-xl border border-border/60 bg-card p-10 text-center text-muted-foreground">
            No hay agentes activos.
          </div>
        ) : (
          agents.map((a) => (
            <AuditRow
              key={a.id}
              agentId={a.id}
              agentName={a.full_name}
              weekStart={monday}
              reported={sumReports(reportsByAgent.get(a.id) ?? [])}
              audit={auditByAgent.get(a.id) ?? null}
            />
          ))
        )}
      </div>
    </div>
  );
}
