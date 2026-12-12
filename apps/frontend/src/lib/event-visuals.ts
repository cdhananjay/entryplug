import type { Event } from "@/lib/api";

export type EventCategory =
  | "Music & Nightlife"
  | "Tech & Conferences"
  | "Workshops"
  | "Arts & Culture"
  | "Sports & Wellness"
  | "Community";

const CATEGORY_KEYWORDS: Array<{
  category: EventCategory;
  keywords: string[];
}> = [
  {
    category: "Music & Nightlife",
    keywords: [
      "music",
      "concert",
      "live",
      "dj",
      "fest",
      "festival",
      "jazz",
      "rock",
      "club",
      "rave",
      "tour",
      "acoustic",
      "night",
    ],
  },
  {
    category: "Tech & Conferences",
    keywords: [
      "tech",
      "conf",
      "conference",
      "summit",
      "dev",
      "ai",
      "hackathon",
      "hack",
      "startup",
      "product",
      "code",
      "data",
    ],
  },
  {
    category: "Workshops",
    keywords: [
      "workshop",
      "bootcamp",
      "class",
      "masterclass",
      "seminar",
      "training",
      "lab",
      "studio",
    ],
  },
  {
    category: "Arts & Culture",
    keywords: [
      "art",
      "gallery",
      "film",
      "cinema",
      "theater",
      "theatre",
      "design",
      "comedy",
      "exhibition",
      "poetry",
    ],
  },
  {
    category: "Sports & Wellness",
    keywords: [
      "run",
      "marathon",
      "yoga",
      "fitness",
      "match",
      "game",
      "cup",
      "wellness",
      "sport",
      "tournament",
    ],
  },
];

const PALETTES = [
  {
    gradient: "from-[#171f33] via-[#26204f] to-[#4631a8]",
    glow: "bg-[#8470ff]/20",
    badge: "bg-[#5038d4]/25 text-white border-white/20",
  },
  {
    gradient: "from-[#221610] via-[#7c2d12] to-[#c2410c]",
    glow: "bg-[#ff6b24]/20",
    badge: "bg-[#d9480f]/25 text-white border-white/20",
  },
  {
    gradient: "from-[#0d1f1d] via-[#134e4a] to-[#0f766e]",
    glow: "bg-[#22c58b]/20",
    badge: "bg-[#12805c]/25 text-white border-white/20",
  },
  {
    gradient: "from-[#0f172a] via-[#1e293b] to-[#334155]",
    glow: "bg-[#38bdf8]/15",
    badge: "bg-slate-600/30 text-white border-white/20",
  },
  {
    gradient: "from-[#1f1635] via-[#3b217a] to-[#5b21b6]",
    glow: "bg-[#a78bfa]/20",
    badge: "bg-[#5b21b6]/25 text-white border-white/20",
  },
  {
    gradient: "from-[#271810] via-[#6b2f13] to-[#9a3412]",
    glow: "bg-[#fb923c]/20",
    badge: "bg-[#9a3412]/25 text-white border-white/20",
  },
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** Infers an event category cleanly from event name and venue since backend stores no category column. */
export function inferEventCategory(
  event: Pick<Event, "name" | "venue">,
): EventCategory {
  const haystack = `${event.name} ${event.venue}`.toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      return entry.category;
    }
  }
  return "Community";
}

export function getEventPalette(seed: string) {
  const idx = hashString(seed) % PALETTES.length;
  return PALETTES[idx];
}

export function getEventPriceSummary(event: Event): {
  minPrice: number | null;
  maxPrice: number | null;
  totalRemaining: number;
  totalCapacity: number;
  totalSold: number;
  hasTickets: boolean;
} {
  const types = event.ticketTypes ?? [];
  if (types.length === 0) {
    return {
      minPrice: null,
      maxPrice: null,
      totalRemaining: 0,
      totalCapacity: 0,
      totalSold: 0,
      hasTickets: false,
    };
  }
  let min = Infinity;
  let max = -Infinity;
  let totalRemaining = 0;
  let totalSold = 0;

  for (const tt of types) {
    const p = Number(tt.price);
    if (Number.isFinite(p)) {
      if (p < min) min = p;
      if (p > max) max = p;
    }
    totalRemaining += Math.max(0, tt.totalAvailable);
    totalSold += Math.max(0, tt.totalSold);
  }

  return {
    minPrice: Number.isFinite(min) ? min : null,
    maxPrice: Number.isFinite(max) ? max : null,
    totalRemaining,
    totalCapacity: totalRemaining + totalSold,
    totalSold,
    hasTickets: true,
  };
}
