import React from "react";
import { UserRole } from "../types";
import { getRoleDisplay } from "../utils/roles";

export function RoleBadge({ role }: { role: UserRole }) {
  if (role < UserRole.STAFF_INITIATE) return null;
  const descriptor = getRoleDisplay(role);

  return (
    <span
      className={`inline-flex items-center text-[10px] font-mono uppercase tracking-[0.14em] px-2 py-0.5 rounded-sm border whitespace-nowrap ${descriptor.badgeClass}`}
    >
      {descriptor.shortLabel}
    </span>
  );
}
