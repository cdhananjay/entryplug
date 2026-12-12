export type Role = "attendee" | "staff" | "organizer";

export const ROLE_STORAGE_KEY = "em_role";
export const ROLE_EVENT_NAME = "em-role-change";

export function getStoredRole(): Role | null {
  if (typeof window === "undefined") {
    return null;
  }
  const value = localStorage.getItem(ROLE_STORAGE_KEY);
  if (value === "attendee" || value === "staff" || value === "organizer") {
    return value;
  }
  return null;
}

export function setStoredRole(role: Role): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ROLE_STORAGE_KEY, role);
    window.dispatchEvent(new CustomEvent(ROLE_EVENT_NAME, { detail: role }));
  }
}

export function removeStoredRole(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(ROLE_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(ROLE_EVENT_NAME, { detail: null }));
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  attendee: "Attendee",
  organizer: "Organizer",
  staff: "Door Staff",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  attendee: "Browse events, buy passes & manage your wallet",
  organizer: "Create events, set tiers & manage door staff",
  staff: "Scan attendee QR codes & check guests in",
};
