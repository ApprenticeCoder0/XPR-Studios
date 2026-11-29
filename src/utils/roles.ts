import { UserRole } from "../types";

export interface RoleDescriptor {
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export function normalizeUserRole(value: unknown): UserRole {
  if (typeof value === "number" && Number.isInteger(value) && value >= UserRole.GUEST && value <= UserRole.ADMIN) {
    return value as UserRole;
  }
  return UserRole.USER;
}

export function canAccessStaff(role?: UserRole | null): boolean {
  return typeof role === "number" && role >= UserRole.STAFF_INITIATE;
}

export function canAccessAdmin(role?: UserRole | null): boolean {
  return typeof role === "number" && role >= UserRole.ADMIN;
}

export function getRoleDisplay(role: UserRole): RoleDescriptor {
  switch (role) {
    case UserRole.ADMIN:
      return {
        label: "Director",
        shortLabel: "DIRECTOR",
        badgeClass: "text-[#E06C6C] border-[#C94A4A]/40 bg-[#C94A4A]/10",
      };
    case UserRole.STAFF_HEAD:
      return {
        label: "Head Staff",
        shortLabel: "HEAD STAFF",
        badgeClass: "text-[#C4A048] border-[#C4A048]/40 bg-[#C4A048]/10",
      };
    case UserRole.STAFF_EXECUTIVE:
      return {
        label: "Executive Staff",
        shortLabel: "EXEC STAFF",
        badgeClass: "text-[#C8B99B] border-[#C8B99B]/35 bg-[#C8B99B]/10",
      };
    case UserRole.STAFF_SENIOR:
      return {
        label: "Senior Staff",
        shortLabel: "SENIOR STAFF",
        badgeClass: "text-[#A7B59B] border-[#5E6B50]/50 bg-[#5E6B50]/15",
      };
    case UserRole.STAFF_INITIATE:
      return {
        label: "Initiate Staff",
        shortLabel: "INITIATE",
        badgeClass: "text-[#D19A5A] border-[#D19A5A]/35 bg-[#D19A5A]/10",
      };
    case UserRole.PARTNERSHIP:
      return {
        label: "Partner",
        shortLabel: "PARTNER",
        badgeClass: "text-[#9C9990] border-[#373B42] bg-[#1B1E21]",
      };
    default:
      return {
        label: "Regiment Cadet",
        shortLabel: "CADET",
        badgeClass: "text-[#9C9990] border-[#26292D] bg-[#141618]",
      };
  }
}
