import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NavBar } from "@/components/nav-bar";

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect("/admin");
  if (!profile.active) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-border/60 bg-card p-8 text-center">
          <h2 className="display text-2xl">Cuenta desactivada</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tu cuenta fue desactivada por el admin. Contáctalo para reactivarla.
          </p>
        </div>
      </div>
    );
  }

  const links = [
    { href: "/app", label: "Mi dashboard" },
    { href: "/app/report", label: "Reportar" },
    { href: "/app/leaderboard", label: "Leaderboard" },
  ];

  return (
    <div>
      <NavBar links={links} name={profile.full_name} role="agent" />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
