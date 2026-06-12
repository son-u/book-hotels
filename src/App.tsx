import { useState, useCallback } from 'react';
import SearchBar from './components/SearchBar';
import HotelInfoPanel from './components/HotelInfoPanel';
import PricingSidebar from './components/PricingSidebar';
import RoomCard from './components/RoomCard';
import { MOCK_HOTEL } from './mockData';
import type { SearchState, SelectedRoom } from './types';

// Default search state — today + 3 nights, 1 room with 2 adults
const today = new Date().toISOString().split('T')[0];
function addDays(d: string, n: number) {
  const date = new Date(d);
  date.setDate(date.getDate() + n);
  return date.toISOString().split('T')[0];
}

const DEFAULT_SEARCH: SearchState = {
  checkin:   today,
  checkout:  addDays(today, 3),
  occupancy: [{ adults: 2, childrenAges: [] }],
};

export default function App() {
  const [search, setSearch]           = useState<SearchState>(DEFAULT_SEARCH);
  const [selectedRoom, setSelectedRoom] = useState<SelectedRoom | null>(null);

  // Max headcount in any single room across all rooms in the current occupancy.
  // Used to check whether a room's capacity is exceeded.
  const maxPaxInAnyRoom = Math.max(
    ...search.occupancy.map((r) => r.adults + r.childrenAges.length)
  );

  // When occupancy changes, auto-deselect the room — the user must
  // consciously re-select with the new guest configuration.
  const handleSearchChange = useCallback((next: SearchState) => {
    const occupancyChanged =
      JSON.stringify(next.occupancy) !== JSON.stringify(search.occupancy);
    if (occupancyChanged) {
      setSelectedRoom(null);
    }
    setSearch(next);
  }, [search.occupancy]);

  const handleSelectPlan = (roomId: string, planIdx: number) => {
    setSelectedRoom({ roomId, planIdx });
  };

  const handleClearSelection = () => setSelectedRoom(null);

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Search Bar ──────────────────────────────────────────── */}
      <SearchBar search={search} onChange={handleSearchChange} />

      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* ── Main Two-column Layout ──────────────────────────── */}
        <div className="grid grid-cols-3 gap-8">

          {/* Left column — Hotel info + Rooms */}
          <div className="col-span-2 flex flex-col gap-10">

            {/* Hotel info */}
            <HotelInfoPanel hotel={MOCK_HOTEL} />

            {/* Available rooms */}
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-4">Available Room Options</h2>
              <div className="space-y-5">
                {MOCK_HOTEL.roomTypes.map((room) => {
                  const isSelected = selectedRoom?.roomId === room.id;
                  return (
                    <RoomCard
                      key={room.id}
                      room={room}
                      isSelected={isSelected}
                      selectedPlanIdx={isSelected ? selectedRoom!.planIdx : 0}
                      onSelectPlan={(planIdx) => handleSelectPlan(room.id, planIdx)}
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
              hotel={MOCK_HOTEL}
              search={search}
              selectedRoom={selectedRoom}
              onClearSelection={handleClearSelection}
            />
          </div>

        </div>
      </div>
    </div>
  );
}
