"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types";

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "No autenticado." };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") return { ok: false as const, error: "Solo admin." };
  return { ok: true as const, supabase, userId: user.id };
}

export async function setAgentActive(agentId: string, active: boolean) {
  const ctx = await assertAdmin();
  if (!ctx.ok) return ctx;
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ active })
    .eq("id", agentId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/agents");
  revalidatePath("/admin");
  return { ok: true };
}

export async function setAgentRole(agentId: string, role: UserRole) {
  const ctx = await assertAdmin();
  if (!ctx.ok) return ctx;
  if (agentId === ctx.userId && role !== "admin") {
    return { ok: false, error: "No puedes quitarte admin a ti mismo." };
  }
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ role })
    .eq("id", agentId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/agents");
  return { ok: true };
}
