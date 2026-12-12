import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export type TicketFilter = "all" | "valid" | "used";

type TicketWalletToolbarProps = {
  counts: { all: number; valid: number; used: number };
  filter: TicketFilter;
  query: string;
  onFilterChange: (filter: TicketFilter) => void;
  onQueryChange: (query: string) => void;
};

export function TicketWalletToolbar({
  counts,
  filter,
  query,
  onFilterChange,
  onQueryChange,
}: TicketWalletToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "valid", label: `Valid (${counts.valid})` },
            { key: "used", label: `Checked In (${counts.used})` },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.key}
            type="button"
            size="sm"
            variant={filter === tab.key ? "default" : "outline"}
            onClick={() => onFilterChange(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className="relative w-full sm:w-64">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search passes or code..."
          aria-label="Search passes or ticket code"
          className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
    </div>
  );
}
