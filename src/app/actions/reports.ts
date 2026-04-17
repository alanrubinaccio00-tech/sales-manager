"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayNY } from "@/lib/dates";

export type ReportInput = {
  report_date?: string;
  leads_contacted: number;
  leads_answered: number;
  appointments_set: number;
  presentations_done: number;
  closings: number;
  premium_total: number;
  notes?: string | null;
};

export async function upsertDailyReport(input: ReportInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "No autenticado." };

  const date = input.report_date ?? todayNY();

  const payload = {
    agent_id: user.id,
    report_date: date,
    leads_contacted: Math.max(0, Math.floor(input.leads_contacted || 0)),
    leads_answered: Math.max(0, Math.floor(input.leads_answered || 0)),
    appointments_set: Math.max(0, Math.floor(input.appointments_set || 0)),
    presentations_done: Math.max(0, Math.floor(input.presentations_done || 0)),
    closings: Math.max(0, Math.floor(input.closings || 0)),
    premium_total: Math.max(0, Number(input.premium_total) || 0),
    notes: input.notes?.trim() ? input.notes.trim() : null,
  };

  if (
    payload.leads_answered > payload.leads_contacted ||
    payload.appointments_set > payload.leads_answered ||
    payload.presentations_done > payload.appointments_set ||
    payload.closings > payload.presentations_done
  ) {
    return {
      ok: false,
      error:
        "Los números del embudo no pueden subir: cada paso debe ser ≤ al anterior.",
    };
  }

  const { error } = await supabase
    .from("daily_reports")
    .upsert(payload, { onConflict: "agent_id,report_date" });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/app");
  revalidatePath("/app/report");
  revalidatePath("/app/leaderboard");
  revalidatePath("/admin");
  return { ok: true };
}
