import { createClient } from "@/lib/supabase/server";
import { ActiveToggle, RoleToggle } from "@/components/agent-actions";
import { cn } from "@/lib/utils";

export default async function AgentsManagement() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("active", { ascending: false })
    .order("full_name");

  const list = profiles ?? [];

  return (
    <div className="space-y-5 animate-fade-up">
      <header>
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Gestión de agentes
        </div>
        <h1 className="display mt-1 text-3xl">Equipo</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Desactiva agentes que salgan del equipo (mantiene histórico). Convierte
          agentes en admin si necesitas un segundo par de ojos.
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-widest text-muted-foreground">
              <th className="py-3 pl-4">Agente</th>
              <th className="py-3">Rol</th>
              <th className="py-3">Estado</th>
              <th className="py-3 pr-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-muted-foreground">
                  Todavía no hay usuarios registrados.
                </td>
              </tr>
            ) : (
              list.map((p) => {
                const isSelf = p.id === user?.id;
                return (
                  <tr
                    key={p.id}
                    className={cn(
                      "border-b border-border/40 last:border-b-0",
                      !p.active && "opacity-60"
                    )}
                  >
                    <td className="py-3 pl-4 font-medium">{p.full_name}</td>
                    <td className="py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] uppercase tracking-widest",
                          p.role === "admin"
                            ? "bg-primary/10 text-primary"
                            : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {p.role}
                      </span>
                    </td>
                    <td className="py-3">
                      {p.active ? (
                        <span className="text-good">Activo</span>
                      ) : (
                        <span className="text-muted-foreground">Desactivado</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center justify-end gap-1">
                        <RoleToggle agentId={p.id} role={p.role} disabled={isSelf} />
                        {!isSelf ? (
                          <ActiveToggle agentId={p.id} active={p.active} />
                        ) : null}
                      </div>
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
