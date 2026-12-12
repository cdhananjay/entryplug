"use client";

import {
  Check,
  ChevronDown,
  Copy,
  LayoutDashboard,
  LogOut,
  QrCode,
  Ticket,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, type Role } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ROLE_ICONS: Record<Role, typeof Ticket> = {
  attendee: Ticket,
  organizer: LayoutDashboard,
  staff: QrCode,
};

type NavbarUserMenuProps = {
  user: {
    id: string;
    name?: string | null;
    email: string;
  };
  effectiveRole: Role;
  onRoleSwitch: (role: Role) => void;
  onSignOut: () => Promise<void>;
};

export function NavbarUserMenu({
  user,
  effectiveRole,
  onRoleSwitch,
  onSignOut,
}: NavbarUserMenuProps) {
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleCopyUserId() {
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      toast.success(
        "User ID copied",
        "Share this ID with an organizer to join event staff.",
      );
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error("Could not copy ID");
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-card pl-1.5 pr-2.5 py-1 text-sm font-medium shadow-xs hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
          {(user.name?.[0] ?? user.email?.[0] ?? "U").toUpperCase()}
        </span>
        <span className="hidden sm:inline max-w-[120px] truncate">
          {user.name || user.email}
        </span>
        <Badge
          variant="secondary"
          className="hidden sm:inline-flex text-[11px] px-2 py-0"
        >
          {ROLE_LABELS[effectiveRole]}
        </Badge>
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 origin-top-right rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-3 py-2.5 border-b border-border/70">
            <p className="text-sm font-semibold truncate">
              {user.name || "Account"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {user.email}
            </p>
            <button
              type="button"
              onClick={handleCopyUserId}
              className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg bg-muted/70 px-2.5 py-1.5 text-left text-[11px] text-muted-foreground hover:bg-muted transition-colors"
            >
              <span className="truncate font-mono">ID: {user.id}</span>
              {copiedId ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>
          </div>

          <div className="py-2 border-b border-border/70">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Switch Workspace
            </p>
            <div className="space-y-0.5">
              {(["attendee", "organizer", "staff"] as Role[]).map((r) => {
                const Icon = ROLE_ICONS[r];
                const isActive = effectiveRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    onClick={() => {
                      setMenuOpen(false);
                      onRoleSwitch(r);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-primary/10 font-medium text-primary"
                        : "hover:bg-accent text-foreground",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {ROLE_LABELS[r]}
                    </span>
                    {isActive && <Check className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setMenuOpen(false);
                await onSignOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
