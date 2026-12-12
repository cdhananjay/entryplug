import { Calendar } from "lucide-react";
import type { Event } from "@/lib/api";
import { getEventPalette, inferEventCategory } from "@/lib/event-visuals";
import { cn, formatEventDateParts } from "@/lib/utils";

type EventCoverProps = {
  event: Pick<Event, "id" | "name" | "venue" | "dateTime" | "slug">;
  className?: string;
  compact?: boolean;
  showDateBadge?: boolean;
  showCategoryBadge?: boolean;
};

/**
 * Architectural geometric cover for events without uploaded artwork.
 * Uses deterministic high-contrast surface palettes and technical markings.
 */
export function EventCover({
  event,
  className,
  compact = false,
  showDateBadge = true,
  showCategoryBadge = true,
}: EventCoverProps) {
  const palette = getEventPalette(event.id || event.slug || event.name);
  const category = inferEventCategory(event);
  const dateParts = formatEventDateParts(event.dateTime);

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden bg-gradient-to-br text-white select-none",
        palette.gradient,
        compact ? "h-36" : "h-48",
        className,
      )}
    >
      {/* Crisp architectural registration grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      {/* Diagonal structural band */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -right-10 -bottom-10 h-44 w-44 rotate-12 border border-white/25",
          palette.glow,
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
      />

      {/* Top metadata row */}
      <div className="relative z-10 flex items-start justify-between gap-2 p-3.5 sm:p-4">
        {showCategoryBadge ? (
          <span className="inline-flex items-center rounded border border-white/25 bg-black/35 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm">
            {category}
          </span>
        ) : (
          <span />
        )}

        {showDateBadge && (
          <div className="flex flex-col items-center rounded-md border border-white/25 bg-black/45 px-2.5 py-1 text-center backdrop-blur-sm">
            <span className="text-[10px] font-semibold tracking-wider text-white/80">
              {dateParts.monthShort}
            </span>
            <span className="font-mono text-base font-bold leading-tight tabular-nums">
              {dateParts.dayNum}
            </span>
          </div>
        )}
      </div>

      {/* Bottom time line */}
      <div className="relative z-10 mt-auto flex items-end justify-between px-4 pb-3 pt-6">
        <div className="flex items-center gap-1.5 text-xs text-white/90 font-medium truncate">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-mono tabular-nums">
            {dateParts.weekdayShort}, {dateParts.time}
          </span>
        </div>
      </div>
    </div>
  );
}
