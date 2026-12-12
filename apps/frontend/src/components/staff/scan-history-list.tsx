import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ScanLogItem } from "./scan-result-banner";

type ScanHistoryListProps = {
  scans: ScanLogItem[];
  onClear: () => void;
};

export function ScanHistoryList({ scans, onClear }: ScanHistoryListProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          Recent Scans ({scans.length})
        </h2>
        {scans.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Clear history
          </button>
        )}
      </div>

      {scans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
          Scanned passes for this session will appear here.
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card overflow-hidden">
          {scans.map((scan) => (
            <li
              key={scan.id}
              className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <code className="font-mono font-semibold text-foreground truncate">
                    {scan.code}
                  </code>
                  <span className="text-xs text-muted-foreground">
                    {scan.scannedAt}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {scan.message}
                </p>
              </div>

              <Badge
                variant={
                  scan.status === "valid"
                    ? "success"
                    : scan.status === "already_used"
                      ? "warning"
                      : "destructive"
                }
              >
                {scan.status === "valid"
                  ? "Valid"
                  : scan.status === "already_used"
                    ? "Used"
                    : "Invalid"}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
