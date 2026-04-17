import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, DailyReport, Profile } from "@/lib/types";
import { sumReports, EMPTY_FUNNEL } from "@/lib/metrics";
import { lastNWeekStarts, weekRangeFromMonday, weekRangeNY } from "@/lib/dates";

type SB = SupabaseClient<Database>;

export async function getActiveAgents(supabase: SB): Promise<Profile[]> {
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("active", true)
    .eq("role", "agent")
    .order("full_name");
  return data ?? [];
}

export async function getReportsInRange(
  supabase: SB,
  fromDate: string,
  toDate: string
): Promise<DailyReport[]> {
  const { data } = await supabase
    .from("daily_reports")
    .select("*")
    .gte("report_date", fromDate)
    .lte("report_date", toDate)
    .order("report_date", { ascending: false });
  return data ?? [];
}

export async function getAgentReports(
  supabase: SB,
  agentId: string,
  fromDate: string,
  toDate: string
): Promise<DailyReport[]> {
  const { data } = await supabase
    .from("daily_reports")
    .select("*")
    .eq("agent_id", agentId)
    .gte("report_date", fromDate)
    .lte("report_date", toDate)
    .order("report_date", { ascending: false });
  return data ?? [];
}

/**
 * Compute weekly team benchmarks (average closings & top 20% closings)
 * for the last N weeks. Returns a map from monday-string → { avg, top }.
 */
export async function getTeamWeeklyBenchmarks(supabase: SB, weeks = 12) {
  const starts = lastNWeekStarts(weeks);
  const firstMonday = starts[0];
  const lastSunday = weekRangeFromMonday(starts[starts.length - 1]).sunday;

  const reports = await getReportsInRange(supabase, firstMonday, lastSunday);

  const byWeekAgent = new Map<string, Map<string, number>>(); // week -> agent -> closings

  for (const r of reports) {
    // Map r.report_date to its week start (Monday in NY)
    const ref = new Date(r.report_date + "T12:00:00-05:00");
    const weekStart = weekRangeNY(ref).monday;
    const weekMap = byWeekAgent.get(weekStart) ?? new Map();
    weekMap.set(r.agent_id, (weekMap.get(r.agent_id) ?? 0) + (r.closings ?? 0));
    byWeekAgent.set(weekStart, weekMap);
  }

  const out = new Map<string, { avg: number; top: number }>();
  for (const week of starts) {
    const agentMap = byWeekAgent.get(week);
    if (!agentMap || agentMap.size === 0) {
      out.set(week, { avg: 0, top: 0 });
      continue;
    }
    const values = [...agentMap.values()].sort((a, b) => b - a);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const topCount = Math.max(1, Math.ceil(values.length * 0.2));
    const topValues = values.slice(0, topCount);
    const top = topValues.reduce((a, b) => a + b, 0) / topValues.length;
    out.set(week, { avg, top });
  }
  return out;
}

/** Sum an agent's reports per week for the last N weeks (closings or premium). */
export async function getAgentWeeklySeries(
  supabase: SB,
  agentId: string,
  weeks = 12
) {
  const starts = lastNWeekStarts(weeks);
  const firstMonday = starts[0];
  const lastSunday = weekRangeFromMonday(starts[starts.length - 1]).sunday;

  const reports = await getAgentReports(supabase, agentId, firstMonday, lastSunday);

  const perWeek = new Map<string, number>();
  for (const r of reports) {
    const ref = new Date(r.report_date + "T12:00:00-05:00");
    const wk = weekRangeNY(ref).monday;
    perWeek.set(wk, (perWeek.get(wk) ?? 0) + (r.closings ?? 0));
  }

  return starts.map((monday) => ({ week: monday, closings: perWeek.get(monday) ?? 0 }));
}

export async function getTeamTotalsForCurrentWeek(supabase: SB) {
  const { monday, sunday } = weekRangeNY();
  const reports = await getReportsInRange(supabase, monday, sunday);
  return { totals: sumReports(reports), reports, monday, sunday };
}

export async function getAgentCurrentWeekTotals(supabase: SB, agentId: string) {
  const { monday, sunday } = weekRangeNY();
  const reports = await getAgentReports(supabase, agentId, monday, sunday);
  return { totals: reports.length ? sumReports(reports) : { ...EMPTY_FUNNEL }, reports };
}
