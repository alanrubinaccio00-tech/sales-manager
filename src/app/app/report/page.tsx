import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { todayNY, prettyDate } from "@/lib/dates";
import { ReportForm } from "@/components/report-form";

export default async function ReportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const today = todayNY();
  const { data: existing } = await supabase
    .from("daily_reports")
    .select("*")
    .eq("agent_id", user.id)
    .eq("report_date", today)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-2xl animate-fade-up">
      <header className="mb-6">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Reporte diario
        </div>
        <h1 className="display mt-1 text-3xl">
          {existing ? "Editar" : "Reportar"} — {prettyDate(today)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ingresa tus números del día. Honesto es más importante que alto.
        </p>
      </header>

      <div className="rounded-2xl border border-border/60 bg-card p-6">
        <ReportForm date={today} initial={existing ?? null} />
      </div>
    </div>
  );
}
