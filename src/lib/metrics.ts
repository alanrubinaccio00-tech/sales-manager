import type { DailyReport, FunnelTotals } from "@/lib/types";

export const EMPTY_FUNNEL: FunnelTotals = {
  leads_contacted: 0,
  leads_answered: 0,
  appointments_set: 0,
  presentations_done: 0,
  closings: 0,
  premium_total: 0,
};

export function sumReports(reports: DailyReport[]): FunnelTotals {
  return reports.reduce<FunnelTotals>(
    (acc, r) => ({
      leads_contacted: acc.leads_contacted + (r.leads_contacted ?? 0),
      leads_answered: acc.leads_answered + (r.leads_answered ?? 0),
      appointments_set: acc.appointments_set + (r.appointments_set ?? 0),
      presentations_done: acc.presentations_done + (r.presentations_done ?? 0),
      closings: acc.closings + (r.closings ?? 0),
      premium_total: acc.premium_total + Number(r.premium_total ?? 0),
    }),
    { ...EMPTY_FUNNEL }
  );
}

export function rate(numerator: number, denominator: number): number | null {
  if (!denominator || denominator <= 0) return null;
  return numerator / denominator;
}

export function fmtRate(r: number | null, digits = 0) {
  if (r === null || !Number.isFinite(r)) return "—";
  return `${(r * 100).toFixed(digits)}%`;
}

export function fmtMoney(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function fmtNum(n: number) {
  return new Intl.NumberFormat("en-US").format(n);
}

export type FunnelRates = {
  response: number | null; // answered / contacted
  appointment: number | null; // appointments / answered
  presentation: number | null; // presentations / appointments
  closing: number | null; // closings / presentations
  overall: number | null; // closings / contacted
};

export function computeRates(t: FunnelTotals): FunnelRates {
  return {
    response: rate(t.leads_answered, t.leads_contacted),
    appointment: rate(t.appointments_set, t.leads_answered),
    presentation: rate(t.presentations_done, t.appointments_set),
    closing: rate(t.closings, t.presentations_done),
    overall: rate(t.closings, t.leads_contacted),
  };
}

export function discrepancy(reported: number | null, crm: number | null): number | null {
  if (reported === null || crm === null) return null;
  const r = Number(reported);
  const c = Number(crm);
  const max = Math.max(r, c);
  if (max === 0) return 0;
  return Math.abs(r - c) / max;
}
