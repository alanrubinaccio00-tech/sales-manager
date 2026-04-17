import { createClient } from "@/lib/supabase/server";
import { getActiveAgents, getReportsInRange } from "@/lib/queries";
import { weekRangeNY, prettyWeek } from "@/lib/dates";
import { sumReports, rate, fmtMoney, fmtRate, fmtNum } from "@/lib/metrics";
import { Medal, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

export default async function LeaderboardPage() {
  const supabase = await createClient();
  const { monday, sunday } = weekRangeNY();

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
      const totals = sumReports(byAgent.get(a.id) ?? []);
      return {
        id: a.id,
        name: a.full_name,
        closings: totals.closings,
        premium: totals.premium_total,
        presentations: totals.presentations_done,
        closeRate: rate(totals.closings, totals.presentations_done),
      };
    })
    .sort((a, b) => {
      if (b.closings !== a.closings) return b.closings - a.closings;
      if (b.premium !== a.premium) return b.premium - a.premium;
      const ra = a.closeRate ?? -1;
      const rb = b.closeRate ?? -1;
      if (rb !== ra) return rb - ra;
      return a.name.localeCompare(b.name);
    });

  const lastIdx = rows.length - 1;

  return (
    <div className="space-y-5 animate-fade-up">
      <header>
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Leaderboard · Semana
        </div>
        <h1 className="display mt-1 text-3xl">{prettyWeek(monday)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Rankeado por cierres. Desempate por prima, tasa de cierre, y nombre.
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-widest text-muted-foreground">
              <th className="w-12 py-3 pl-4">#</th>
              <th className="py-3">Agente</th>
              <th className="py-3 text-right">Cierres</th>
              <th className="py-3 text-right">Prima</th>
              <th className="hidden py-3 pr-4 text-right md:table-cell">Cierre / Pres.</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-muted-foreground">
                  Todavía no hay agentes activos.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => {
                const isLast = i === lastIdx && rows.length > 1;
                const medal = i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : null;
                return (
                  <tr
                    key={r.id}
                    className={cn(
                      "border-b border-border/40 last:border-b-0 transition-colors",
                      medal === "gold" && "bg-amber-400/5",
                      medal === "silver" && "bg-zinc-300/[0.04]",
                      medal === "bronze" && "bg-orange-400/5",
                      isLast && "opacity-70"
                    )}
                  >
                    <td className="py-3 pl-4">
                      {medal === "gold" ? (
                        <Trophy className="h-4 w-4 text-amber-400" />
                      ) : medal === "silver" ? (
                        <Medal className="h-4 w-4 text-zinc-300" />
                      ) : medal === "bronze" ? (
                        <Medal className="h-4 w-4 text-orange-400" />
                      ) : (
                        <span className="num text-muted-foreground">{i + 1}</span>
                      )}
                    </td>
                    <td className="py-3 font-medium">{r.name}</td>
                    <td className="num py-3 text-right">{fmtNum(r.closings)}</td>
                    <td className="num py-3 text-right">{fmtMoney(r.premium)}</td>
                    <td className="num hidden py-3 pr-4 text-right text-muted-foreground md:table-cell">
                      {fmtRate(r.closeRate)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
