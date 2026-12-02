// ─── Occupancy ────────────────────────────────────────────────────────────────

export interface GuestRequirement {
  adults: number;
  children: { age: number; needsBed?: boolean }[];
}

export interface RoomAssignment {
  roomType: RoomType;
  adults: number;
  children: { age: number; needsBed: boolean }[];
  planIdx?: number;
}

/**
 * Per-room occupancy input.
 * childrenNeedBed is parallel to childrenAges:
 *   true  → child needs a physical extra bed (EBC charge)
 *   false → child shares parents' bed (CNB charge, or free if age ≤ 4)
 */
export type RoomOccupancy = {
  adults: number;
  childrenAges: number[];        // age per child (0–11)
  childrenNeedBed?: boolean[];   // parallel to childrenAges
};

// ─── Pricing ──────────────────────────────────────────────────────────────────

/**
 * RateCard — the 5-pillar Indian hospitality pricing structure.
 */
export interface RateCard {
  double:       number;   // DBL — 2 adults base rate (required)
  single?:      number;   // SGL — 1 adult
  extraAdult?:  number;   // EBA — 3rd adult rollaway
  extraChild?:  number;   // EBC — child 5–11 with extra bed
  childNoBed?:  number;   // CNB — child 5–11, shares parents' bed
}

/** One meal-plan pricing option within a room type */
export interface RatePlan {
  planName: string;                             // e.g. "Room Only", "With Breakfast"
  mealPlan: 'EP' | 'CP' | 'MAP' | 'AP' | 'AI';
  includesBreakfast: boolean;
  rates: RateCard;                              // single rate card for this plan
}

// ─── Room ─────────────────────────────────────────────────────────────────────

export interface RoomType {
  id: string;
  name: string;                   // e.g. "Deluxe Room"
  capacity: number;               // max guests (headcount)
  baseOccupancy?: number;         // default 2 (DBL)
  features: string[];             // e.g. ["King Bed", "Sea View", "Balcony"]
  imageUrl?: string;
  rates: RateCard;                // fallback base rate card
  ratePlans?: RatePlan[];         // optional meal-plan variants
}

// ─── Hotel ────────────────────────────────────────────────────────────────────

export interface Hotel {
  id: string;
  name: string;
  stars: 3 | 4 | 5;
  rating: number;
  reviews: number;
  location: string;
  description: string;
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];
  images: string[];
  roomTypes: RoomType[];
}

// ─── Search State ─────────────────────────────────────────────────────────────

export interface SearchState {
  checkin: string;           // YYYY-MM-DD
  checkout: string;          // YYYY-MM-DD
  guests: GuestRequirement;
}

export interface SelectedRoom {
  roomId: string;
  planIdx: number;           // index into ratePlans (0 = base rates if no plans)
}
