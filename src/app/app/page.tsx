import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  getAgentCurrentWeekTotals,
  getAgentWeeklySeries,
  getTeamWeeklyBenchmarks,
} from "@/lib/queries";
import { prettyWeek, todayNY, weekRangeNY } from "@/lib/dates";
import { computeRates, fmtMoney, fmtRate } from "@/lib/metrics";
import { StatCard } from "@/components/stat-card";
import { Funnel } from "@/components/funnel";
import { WeeklyChart, type WeeklyPoint } from "@/components/weekly-chart";
import { Button } from "@/components/ui/button";
import { CalendarCheck2 } from "lucide-react";

export default async function AgentDashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { monday } = weekRangeNY();
  const [{ totals }, series, benchmarks] = await Promise.all([
    getAgentCurrentWeekTotals(supabase, user.id),
    getAgentWeeklySeries(supabase, user.id, 12),
    getTeamWeeklyBenchmarks(supabase, 12),
  ]);

  const rates = computeRates(totals);

  const chartData: WeeklyPoint[] = series.map((pt) => {
    const bm = benchmarks.get(pt.week) ?? { avg: 0, top: 0 };
    return {
      week: pt.week.slice(5), // MM-DD
      value: pt.closings,
      teamAvg: Number(bm.avg.toFixed(1)),
      teamTop: Number(bm.top.toFixed(1)),
    };
  });

  const today = todayNY();
  const { data: todayReport } = await supabase
    .from("daily_reports")
    .select("id")
    .eq("agent_id", user.id)
    .eq("report_date", today)
    .maybeSingle();

  return (
    <div className="space-y-6 animate-fade-up">
      <header className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Mi semana
          </div>
          <h1 className="display mt-1 text-3xl">{prettyWeek(monday)}</h1>
        </div>
        <Button asChild size="lg" variant={todayReport ? "outline" : "default"}>
          <Link href="/app/report">
            <CalendarCheck2 className="mr-1 h-4 w-4" />
            {todayReport ? "Editar reporte de hoy" : "Reportar hoy"}
          </Link>
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Cierres" value={totals.closings} tone="good" />
        <StatCard label="Prima" value={fmtMoney(totals.premium_total)} />
        <StatCard label="Tasa cierre" value={fmtRate(rates.closing)} sub="sobre presentaciones" />
        <StatCard label="Tasa global" value={fmtRate(rates.overall, 1)} sub="cierres / contactos" />
      </div>

      <Funnel totals={totals} title="Embudo de la semana" />

      <WeeklyChart data={chartData} label="Cierres semanales (últimas 12 semanas)" />
    </div>
  );
}
