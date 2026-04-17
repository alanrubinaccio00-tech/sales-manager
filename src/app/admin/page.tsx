import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getActiveAgents, getReportsInRange } from "@/lib/queries";
import { weekRangeNY, prettyWeek, todayNY } from "@/lib/dates";
import { sumReports, fmtMoney, fmtNum, fmtRate, rate } from "@/lib/metrics";
import { StatCard } from "@/components/stat-card";
import { Check, ChevronRight, Minus } from "lucide-react";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { monday, sunday } = weekRangeNY();
  const today = todayNY();

  const [agents, reports] = await Promise.all([
    getActiveAgents(supabase),
    getReportsInRange(supabase, monday, sunday),
  ]);

  const byAgent = new Map<string, typeof reports>();
  for (const r of reports) {
    const list = byAgent.get(r.agent_id) ?? [];
    list.push(r);
    byAgent.set(r.agent_id, list);
  }

  const rows = agents
    .map((a) => {
      const list = byAgent.get(a.id) ?? [];
      const totals = sumReports(list);
      const reportedToday = list.some((r) => r.report_date === today);
      return {
        id: a.id,
        name: a.full_name,
        closings: totals.closings,
        premium: totals.premium_total,
        contacts: totals.leads_contacted,
        presentations: totals.presentations_done,
        closeRate: rate(totals.closings, totals.presentations_done),
        reportedToday,
      };
    })
    .sort((a, b) => {
      if (b.closings !== a.closings) return b.closings - a.closings;
      if (b.premium !== a.premium) return b.premium - a.premium;
      return a.name.localeCompare(b.name);
    });

  const teamTotals = sumReports(reports);
  const reportedTodayCount = rows.filter((r) => r.reportedToday).length;

  return (
    <div className="space-y-6 animate-fade-up">
      <header className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Dashboard del equipo
          </div>
          <h1 className="display mt-1 text-3xl">{prettyWeek(monday)}</h1>
        </div>
        <div className="text-sm text-muted-foreground">
          <span className="num text-foreground">{reportedTodayCount}</span> de{" "}
          <span className="num text-foreground">{agents.length}</span> reportaron hoy
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <StatCard label="Leads" value={fmtNum(teamTotals.leads_contacted)} />
        <StatCard label="Contestaron" value={fmtNum(teamTotals.leads_answered)} />
        <StatCard label="Agendados" value={fmtNum(teamTotals.appointments_set)} />
        <StatCard label="Presentaciones" value={fmtNum(teamTotals.presentations_done)} />
        <StatCard label="Cierres" value={fmtNum(teamTotals.closings)} tone="good" />
        <StatCard label="Prima" value={fmtMoney(teamTotals.premium_total)} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-widest text-muted-foreground">
              <th className="w-12 py-3 pl-4">#</th>
              <th className="py-3">Agente</th>
              <th className="w-16 py-3 text-center">Hoy</th>
              <th className="py-3 text-right">Contactos</th>
              <th className="hidden py-3 text-right md:table-cell">Presentaciones</th>
              <th className="py-3 text-right">Cierres</th>
              <th className="py-3 text-right">Prima</th>
              <th className="hidden py-3 text-right md:table-cell">% Cierre</th>
              <th className="w-10 py-3 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-muted-foreground">
                  Todavía no hay agentes activos.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr
                  key={r.id}
                  className="border-b border-border/40 last:border-b-0 hover:bg-accent/40"
                >
                  <td className="num py-3 pl-4 text-muted-foreground">{i + 1}</td>
                  <td className="py-3">
                    <Link href={`/admin/agent/${r.id}`} className="font-medium hover:underline">
                      {r.name}
                    </Link>
                  </td>
                  <td className="py-3 text-center">
                    {r.reportedToday ? (
                      <Check className="mx-auto h-4 w-4 text-good" />
                    ) : (
                      <Minus className="mx-auto h-4 w-4 text-muted-foreground/60" />
                    )}
                  </td>
                  <td className="num py-3 text-right">{fmtNum(r.contacts)}</td>
                  <td className="num hidden py-3 text-right md:table-cell">
                    {fmtNum(r.presentations)}
                  </td>
                  <td className="num py-3 text-right">{fmtNum(r.closings)}</td>
                  <td className="num py-3 text-right">{fmtMoney(r.premium)}</td>
                  <td className="num hidden py-3 text-right text-muted-foreground md:table-cell">
                    {fmtRate(r.closeRate)}
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <Link
                      href={`/admin/agent/${r.id}`}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label="Ver detalle"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
