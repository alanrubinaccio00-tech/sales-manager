"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AuditInput = {
  agent_id: string;
  week_start: string;
  crm_leads_contacted: number | null;
  crm_leads_answered: number | null;
  crm_appointments: number | null;
  crm_presentations: number | null;
  crm_closings: number | null;
  crm_premium_total: number | null;
  admin_notes?: string | null;
};

function cleanInt(v: number | null): number | null {
  if (v === null || Number.isNaN(v)) return null;
  return Math.max(0, Math.floor(v));
}

function cleanNum(v: number | null): number | null {
  if (v === null || Number.isNaN(v)) return null;
  return Math.max(0, Number(v));
}

export async function upsertWeeklyAudit(input: AuditInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "No autenticado." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") return { ok: false, error: "Solo admin." };

  const payload = {
    agent_id: input.agent_id,
    week_start: input.week_start,
    crm_leads_contacted: cleanInt(input.crm_leads_contacted),
    crm_leads_answered: cleanInt(input.crm_leads_answered),
    crm_appointments: cleanInt(input.crm_appointments),
    crm_presentations: cleanInt(input.crm_presentations),
    crm_closings: cleanInt(input.crm_closings),
    crm_premium_total: cleanNum(input.crm_premium_total),
    admin_notes: input.admin_notes?.trim() ? input.admin_notes.trim() : null,
  };

  const { error } = await supabase
    .from("weekly_audits")
    .upsert(payload, { onConflict: "agent_id,week_start" });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/audit");
  return { ok: true };
}
