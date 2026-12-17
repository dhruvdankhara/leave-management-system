"use client";

import { useAppSelector } from "@/store/hooks";
import { formatRoleLabel } from "@/lib/leave-utils";

export function PanelFooter() {
  const { user } = useAppSelector((state) => state.auth);
  const roles = useAppSelector((state) => state.constraints.data.roles);

  return (
    <footer className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t px-6 py-3 text-xs">
      <span>Leave Management System </span>
      <span>
        {user
          ? `You logged in as ${user.name} (${formatRoleLabel(user.role, roles)})`
          : "All rights reserved"}
      </span>
    </footer>
  );
}
