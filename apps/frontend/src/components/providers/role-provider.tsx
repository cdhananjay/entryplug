"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getStoredRole,
  ROLE_EVENT_NAME,
  type Role,
  removeStoredRole,
  setStoredRole,
} from "@/lib/auth";

type RoleContextValue = {
  role: Role;
  mounted: boolean;
  setRole: (role: Role) => void;
  clearRole: () => void;
};

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("attendee");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setRoleState(getStoredRole() ?? "attendee");
    setMounted(true);

    const onRoleChange = (event: Event) => {
      const custom = event as CustomEvent<Role | null>;
      setRoleState(custom.detail ?? "attendee");
    };
    const onStorage = () => {
      setRoleState(getStoredRole() ?? "attendee");
    };
    window.addEventListener(ROLE_EVENT_NAME, onRoleChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(ROLE_EVENT_NAME, onRoleChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setRole = useCallback((next: Role) => {
    setStoredRole(next);
    setRoleState(next);
  }, []);

  const clearRole = useCallback(() => {
    removeStoredRole();
    setRoleState("attendee");
  }, []);

  return (
    <RoleContext.Provider value={{ role, mounted, setRole, clearRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used within RoleProvider");
  }
  return ctx;
}
