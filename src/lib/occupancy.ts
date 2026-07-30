import type { RoomOccupancy, RateCard, RoomAssignment } from '../types';

// ─── Child classification ─────────────────────────────────────────────────────

export type ChildTier = 'infant' | 'ebc' | 'cnb';

/** Classify a child by age and bed preference */
export function classifyChild(age: number, needsBed?: boolean): ChildTier {
  if (age <= 4) return 'infant'; // infant — 0-4 years
  if (needsBed) return 'ebc';
  return 'cnb';
}

// ─── Per-room helpers ─────────────────────────────────────────────────────────

/** Adults + EBC children (both need a bed) */
export function getRoomBedPax(room: RoomOccupancy): number {
  const needsBedCount = room.childrenAges.filter((age, i) => {
    if (age <= 4) return false; // infant — free, no bed needed
    return room.childrenNeedBed?.[i] === true;
  }).length;
  return room.adults + needsBedCount;
}

/** Max bed-pax across all rooms */
export function getMaxRoomBedPax(occupancy: RoomOccupancy[]): number {
  if (occupancy.length === 0) return 1;
  return Math.max(...occupancy.map(getRoomBedPax));
}

/** Max paying pax (adults + children ≥5) per room */
export function getMaxRoomPayingPax(occupancy: RoomOccupancy[]): number {
  if (occupancy.length === 0) return 1;
  return Math.max(
    ...occupancy.map((room) =>
      room.adults + room.childrenAges.filter((a) => a >= 5).length
    )
  );
}

// ─── Cross-room helpers ───────────────────────────────────────────────────────

/** Total pax needing a vehicle seat (infants excluded) */
export function getTotalSeatedPax(occupancy: RoomOccupancy[]): number {
  return occupancy.reduce((total, room) => {
    const payingChildren = room.childrenAges.filter((a) => a >= 5).length;
    return total + room.adults + payingChildren;
  }, 0);
}

/**
 * Aggregate child counts across all rooms.
 * Returns { infants, ebc, cnb }
 */
export function getChildCounts(occupancy: RoomOccupancy[]): {
  infants: number;
  ebc: number;
  cnb: number;
} {
  let infants = 0, ebc = 0, cnb = 0;
  for (const room of occupancy) {
    for (let i = 0; i < room.childrenAges.length; i++) {
      const age = room.childrenAges[i];
      const needsBed = room.childrenNeedBed?.[i] === true;
      if (age <= 4) infants++;
      else if (needsBed) ebc++;
      else cnb++;
    }
  }
  return { infants, ebc, cnb };
}

export function getRoomCount(occupancy: RoomOccupancy[]): number {
  return occupancy.length;
}

export function getTotalAdults(occupancy: RoomOccupancy[]): number {
  return occupancy.reduce((s, r) => s + r.adults, 0);
}

// ─── Per-room cost breakdown ──────────────────────────────────────────────────

/**
 * Compute the per-night cost for a single room given a RateCard.
 * Returns a breakdown of adult, EBC and CNB costs.
 */
export function computeRoomCost(
  room: RoomOccupancy,
  rates: RateCard,
  baseOccupancy = 2,
): {
  adultCost: number;
  ebcCost: number;
  cnbCost: number;
} {
  const { adults, childrenAges, childrenNeedBed } = room;

  // Adult cost
  let adultCost = rates.double; // default: DBL rate
  if (adults === 1 && rates.single) {
    adultCost = rates.single;
  } else if (adults > baseOccupancy && rates.extraAdult) {
    adultCost = rates.double + (adults - baseOccupancy) * rates.extraAdult;
  }

  // Child costs
  let ebcCost = 0;
  let cnbCost = 0;
  for (let i = 0; i < childrenAges.length; i++) {
    const age = childrenAges[i];
    if (age <= 4) continue; // infant — free
    const needsBed = childrenNeedBed?.[i] === true;
    if (needsBed && rates.extraChild) {
      ebcCost += rates.extraChild;
    } else if (!needsBed && rates.childNoBed) {
      cnbCost += rates.childNoBed;
    }
  }

  return { adultCost, ebcCost, cnbCost };
}

// ─── RoomAssignment / RoomCombination cost helpers ────────────────────────────

export function computeAssignmentCost(
  assignment: RoomAssignment,
  rates: RateCard
): {
  adultCost: number;
  ebcCost: number;
  cnbCost: number;
} {
  const { adults, children, roomType } = assignment;
  const baseOccupancy = roomType.baseOccupancy ?? 2;

  // Adult cost
  let adultCost = rates.double;
  if (adults === 1 && rates.single) {
    adultCost = rates.single;
  } else if (adults > baseOccupancy && rates.extraAdult) {
    adultCost = rates.double + (adults - baseOccupancy) * rates.extraAdult;
  }

  // Child costs (only age >= 5 are charged)
  let ebcCost = 0;
  let cnbCost = 0;
  for (const child of children) {
    const { age, needsBed } = child;
    if (age <= 4) continue; // infant — free
    if (needsBed && rates.extraChild) {
      ebcCost += rates.extraChild;
    } else if (!needsBed && rates.childNoBed) {
      cnbCost += rates.childNoBed;
    }
  }

  return { adultCost, ebcCost, cnbCost };
}

export function calcRoomsCost(assignments: RoomAssignment[], nights: number): number {
  return assignments.reduce((sum, assignment) => {
    const plan = assignment.roomType.ratePlans?.[assignment.planIdx ?? 0];
    const rates = plan?.rates ?? assignment.roomType.rates;
    const { adultCost, ebcCost, cnbCost } = computeAssignmentCost(assignment, rates);
    return sum + (adultCost + ebcCost + cnbCost) * nights;
  }, 0);
}

// ─── Stay helpers ─────────────────────────────────────────────────────────────

export function calcNights(checkin: string, checkout: string): number | null {
  if (!checkin || !checkout) return null;
  const diff = (new Date(checkout).getTime() - new Date(checkin).getTime()) / 86_400_000;
  return diff > 0 ? Math.round(diff) : null;
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
