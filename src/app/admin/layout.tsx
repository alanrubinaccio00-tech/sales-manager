import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NavBar } from "@/components/nav-bar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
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

  if (!profile || profile.role !== "admin") redirect("/app");

  const links = [
    { href: "/admin", label: "Equipo" },
    { href: "/admin/audit", label: "Auditoría" },
    { href: "/admin/agents", label: "Agentes" },
  ];

  return (
    <div>
      <NavBar links={links} name={profile.full_name} role="admin" />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
