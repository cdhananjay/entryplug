import { CheckCircle2, QrCode, ShieldCheck } from "lucide-react";

export function HeroPassStage() {
  return (
    <div className="grid gap-4 sm:grid-cols-12">
      <div className="overflow-hidden border border-border bg-card shadow-md ticket-chamfer sm:col-span-12">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#121722] px-5 py-3 text-xs text-slate-300">
          <span className="font-mono">PASS #EP-2026-841</span>
          <span className="inline-flex items-center gap-1.5 rounded bg-[#22c58b]/18 px-2 py-0.5 text-[11px] font-medium text-[#4ade80]">
            <CheckCircle2 className="h-3 w-3" />
            Ready at door
          </span>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-12 sm:items-center">
          <div className="space-y-4 sm:col-span-8">
            <div className="space-y-1">
              <p className="text-xs font-medium text-primary">
                Digital Admission Stub
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground leading-tight">
                Midnight Synth Showcase
              </h2>
              <p className="text-sm text-muted-foreground">
                Civic Sound Hall · Doors 19:30 · Sat Dec 19
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs">
              <div>
                <p className="text-muted-foreground">Tier</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  GA Floor Standing
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Validation</p>
                <p className="mt-0.5 font-mono font-medium text-foreground">
                  Single-use QR code
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 p-4 sm:col-span-4">
            <QrCode className="h-20 w-20 text-foreground stroke-[1.4]" />
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              EP-841-9F2A
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs sm:col-span-7">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-success/12 text-success">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Check-in approved
            </p>
            <p className="text-xs text-muted-foreground">
              Duplicate scans are flagged immediately
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-medium text-success tabular-nums">
          Admitted
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 shadow-xs sm:col-span-5">
        <div>
          <p className="text-xs text-muted-foreground">Tier control</p>
          <p className="text-sm font-semibold text-foreground">
            Early Bird &amp; VIP pools
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-primary tabular-nums">
          Live counts
        </span>
      </div>
    </div>
  );
}
