import { useState } from 'react';
import SearchBar from './components/SearchBar';
import HotelInfoPanel from './components/HotelInfoPanel';
import PricingSidebar from './components/PricingSidebar';
import RoomCard from './components/RoomCard';
import RoomConfigurator from './components/RoomConfigurator';
import { MOCK_HOTEL } from './mockData';
import type { SearchState, RoomAssignment, GuestRequirement } from './types';
import { calcNights } from './lib/occupancy';

// Default search state — today + 3 nights, 2 adults
const today = new Date().toISOString().split('T')[0];
function addDays(d: string, n: number) {
  const date = new Date(d);
  date.setDate(date.getDate() + n);
  return date.toISOString().split('T')[0];
}

const DEFAULT_SEARCH: SearchState = {
  checkin:   today,
  checkout:  addDays(today, 3),
  guests:    { adults: 2, children: [] },
};

function syncAssignments(prev: RoomAssignment[], guests: GuestRequirement): RoomAssignment[] {
  let next = prev.map(a => ({ ...a, children: [...a.children] }));

  // 1. Ensure room count does not exceed number of adults
  if (next.length > guests.adults) {
    const excess = next.slice(guests.adults);
    next = next.slice(0, guests.adults);
    for (const r of excess) {
      next[0].adults += r.adults;
      next[0].children.push(...r.children);
    }
  }

  // 2. Adjust total adults to match guests.adults
  const currentAdults = next.reduce((s, r) => s + r.adults, 0);
  if (currentAdults < guests.adults) {
    next[0].adults += (guests.adults - currentAdults);
  } else if (currentAdults > guests.adults) {
    let excess = currentAdults - guests.adults;
    for (let i = next.length - 1; i >= 0; i--) {
      if (excess <= 0) break;
      const remove = Math.min(excess, next[i].adults - 1);
      next[i].adults -= remove;
      excess -= remove;
    }
  }

  // 3. Re-allocate children to match search children list
  const searchKids = guests.children.map(c => ({ age: c.age, needsBed: c.needsBed ?? false }));
  const ageCounts: Record<number, number> = {};
  for (const k of searchKids) {
    ageCounts[k.age] = (ageCounts[k.age] || 0) + 1;
  }

  const newAssignments = next.map(r => ({ ...r, children: [] as typeof searchKids }));
  
  for (const origRoom of prev) {
    for (const child of origRoom.children) {
      if (ageCounts[child.age] && ageCounts[child.age] > 0) {
        const rIdx = prev.indexOf(origRoom);
        if (rIdx < newAssignments.length) {
          newAssignments[rIdx].children.push({ ...child });
          ageCounts[child.age]--;
        }
      }
    }
  }

  for (const ageStr in ageCounts) {
    const age = Number(ageStr);
    const count = ageCounts[age];
    for (let i = 0; i < count; i++) {
      newAssignments[0].children.push({ age, needsBed: false });
    }
  }

  return newAssignments;
}

export default function App() {
  const [search, setSearch] = useState<SearchState>(DEFAULT_SEARCH);
  const [prevGuests, setPrevGuests] = useState(search.guests);
  const [assignments, setAssignments] = useState<RoomAssignment[]>(() => {
    return [{
      roomType: MOCK_HOTEL.roomTypes[0],
      adults: DEFAULT_SEARCH.guests.adults,
      children: [],
      planIdx: 0
    }];
  });

  // Sync active combination when search guests change during render (avoids useEffect cascading renders)
  if (search.guests !== prevGuests) {
    setPrevGuests(search.guests);
    setAssignments(prev => syncAssignments(prev, search.guests));
  }

  // Nights calculation
  const nights = calcNights(search.checkin, search.checkout) ?? 3;

  // Handle plan updates from RoomCard click
  const handleSelectPlanForRoomCard = (roomId: string, planIdx: number) => {
    const nextAssignments = assignments.map((a) =>
      a.roomType.id === roomId ? { ...a, planIdx } : a
    );
    setAssignments(nextAssignments);
  };

  // Max guest headcount in any single room in the assignments (excluding infants)
  const maxPaxInAnyRoom = assignments.length > 0
    ? Math.max(
        ...assignments.map(
          (a) => a.adults + a.children.filter((c) => c.age >= 5).length
        )
      )
    : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── Search Bar ──────────────────────────────────────────── */}
      <SearchBar search={search} onChange={setSearch} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* ── Main Two-column Layout ──────────────────────────── */}
        <div className="grid grid-cols-3 gap-8">
          {/* Left column — Hotel info + Configurator + Rooms */}
          <div className="col-span-2 flex flex-col gap-10">
            {/* Hotel info */}
            <HotelInfoPanel hotel={MOCK_HOTEL} />

            {/* Room Configurator */}
            <RoomConfigurator
              assignments={assignments}
              onChangeAssignments={setAssignments}
              availableRoomTypes={MOCK_HOTEL.roomTypes}
              totalGuests={search.guests}
            />

            {/* Catalog details for reference */}
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-4">Available Room Options</h2>
              <div className="space-y-5">
                {MOCK_HOTEL.roomTypes.map((room) => {
                  const isSelected =
                    assignments.some((a) => a.roomType.id === room.id);
                  const selectedPlanIdx =
                    assignments.find((a) => a.roomType.id === room.id)?.planIdx ?? 0;

                  return (
                    <RoomCard
                      key={room.id}
                      room={room}
                      isSelected={isSelected}
                      selectedPlanIdx={selectedPlanIdx}
                      onSelectPlan={(planIdx) => handleSelectPlanForRoomCard(room.id, planIdx)}
                      maxPaxInAnyRoom={maxPaxInAnyRoom}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column — Pricing sidebar */}
          <div className="col-span-1">
            <PricingSidebar
              search={search}
              assignments={assignments}
              nights={nights}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
