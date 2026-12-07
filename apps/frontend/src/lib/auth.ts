export type Role = "attendee" | "staff" | "organizer";

export const ROLE_STORAGE_KEY = "em_role";

export function getStoredRole(): Role | null {
  if (typeof window === "undefined") {
    return null;
  }
  const value = localStorage.getItem(ROLE_STORAGE_KEY);
  if (!value) {
    return null;
  }
  return value as Role;
}

export function setStoredRole(role: Role): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ROLE_STORAGE_KEY, role);
  }
}

export function removeStoredRole(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(ROLE_STORAGE_KEY);
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  attendee: "Attendee",
  staff: "Staff",
  organizer: "Organizer (Admin)",
};
