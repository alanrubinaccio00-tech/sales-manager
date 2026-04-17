import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  getAgentReports,
  getAgentWeeklySeries,
  getTeamWeeklyBenchmarks,
} from "@/lib/queries";
import { lastNWeekStarts, weekRangeNY, weekRangeFromMonday, prettyWeek, prettyDate } from "@/lib/dates";
import { sumReports, computeRates, fmtMoney, fmtNum, fmtRate } from "@/lib/metrics";
import { StatCard } from "@/components/stat-card";
import { Funnel } from "@/components/funnel";
import { WeeklyChart, type WeeklyPoint } from "@/components/weekly-chart";
import { ArrowLeft } from "lucide-react";

export default async function AgentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: agent } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .single();
  if (!agent) notFound();

  const { monday, sunday } = weekRangeNY();
  const starts = lastNWeekStarts(4);
  const rangeStart = starts[0];
  const rangeEnd = weekRangeFromMonday(starts[starts.length - 1]).sunday;

  const [currentWeekReports, fourWeekReports, series, benchmarks] = await Promise.all([
    getAgentReports(supabase, id, monday, sunday),
    getAgentReports(supabase, id, rangeStart, rangeEnd),
    getAgentWeeklySeries(supabase, id, 12),
    getTeamWeeklyBenchmarks(supabase, 12),
  ]);

  const weekTotals = sumReports(currentWeekReports);
  const fourWeekTotals = sumReports(fourWeekReports);
  const weekRates = computeRates(weekTotals);

  const chartData: WeeklyPoint[] = series.map((pt) => {
    const bm = benchmarks.get(pt.week) ?? { avg: 0, top: 0 };
    return {
      week: pt.week.slice(5),
      value: pt.closings,
      teamAvg: Number(bm.avg.toFixed(1)),
      teamTop: Number(bm.top.toFixed(1)),
    };
  });

  const currentBm = benchmarks.get(monday) ?? { avg: 0, top: 0 };

  return (
    <div className="space-y-6 animate-fade-up">
      <header className="flex items-center gap-3">
        <Link
          href="/admin"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/60 text-muted-foreground hover:text-foreground"
          aria-label="Volver"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Agente · {prettyWeek(monday)}
          </div>
          <h1 className="display mt-1 text-3xl">{agent.full_name}</h1>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Cierres semana" value={weekTotals.closings} tone="good" />
        <StatCard label="Prima semana" value={fmtMoney(weekTotals.premium_total)} />
        <StatCard
          label="vs. promedio"
          value={currentBm.avg ? `${((weekTotals.closings - currentBm.avg)).toFixed(1)}` : "—"}
          sub={`Promedio equipo: ${currentBm.avg.toFixed(1)}`}
          tone={weekTotals.closings >= currentBm.avg ? "good" : "warn"}
        />
        <StatCard
          label="vs. top 20%"
          value={currentBm.top ? `${((weekTotals.closings - currentBm.top)).toFixed(1)}` : "—"}
          sub={`Top 20%: ${currentBm.top.toFixed(1)}`}
          tone={weekTotals.closings >= currentBm.top ? "good" : "warn"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Funnel totals={weekTotals} title="Embudo de la semana actual" />
        <Funnel totals={fourWeekTotals} title="Embudo últimas 4 semanas" />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-card p-5">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Tasas (semana)
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <Metric label="Respuesta" value={fmtRate(weekRates.response)} />
            <Metric label="Agendamiento" value={fmtRate(weekRates.appointment)} />
            <Metric label="Presentación" value={fmtRate(weekRates.presentation)} />
            <Metric label="Cierre" value={fmtRate(weekRates.closing)} />
            <Metric label="Global" value={fmtRate(weekRates.overall, 1)} />
          </dl>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-5">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Reportes recientes
          </div>
          <ul className="mt-3 divide-y divide-border/40 text-sm">
            {fourWeekReports.slice(0, 10).map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">{prettyDate(r.report_date)}</span>
                <span className="num">
                  {fmtNum(r.closings)} cierres · {fmtMoney(Number(r.premium_total))}
                </span>
              </li>
            ))}
            {fourWeekReports.length === 0 ? (
              <li className="py-4 text-center text-muted-foreground">Sin reportes todavía.</li>
            ) : null}
          </ul>
        </div>
      </div>

      <WeeklyChart data={chartData} label="Cierres semanales (últimas 12 semanas)" />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="num mt-1 text-lg">{value}</dd>
    </div>
  );
}
