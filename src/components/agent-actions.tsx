"use client";

import { useTransition } from "react";
import { setAgentActive, setAgentRole } from "@/app/actions/agents";
import { Button } from "@/components/ui/button";
import type { UserRole } from "@/lib/types";

export function ActiveToggle({
  agentId,
  active,
}: {
  agentId: string;
  active: boolean;
}) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant={active ? "outline" : "secondary"}
      disabled={pending}
      onClick={() => start(async () => void (await setAgentActive(agentId, !active)))}
    >
      {active ? "Desactivar" : "Reactivar"}
    </Button>
  );
}

export function RoleToggle({
  agentId,
  role,
  disabled,
}: {
  agentId: string;
  role: UserRole;
  disabled?: boolean;
}) {
  const [pending, start] = useTransition();
  const next: UserRole = role === "admin" ? "agent" : "admin";
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending || disabled}
      onClick={() => start(async () => void (await setAgentRole(agentId, next)))}
    >
      {role === "admin" ? "Quitar admin" : "Hacer admin"}
    </Button>
  );
}
