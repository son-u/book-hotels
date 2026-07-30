import { FiTrash2, FiPlus, FiAlertTriangle, FiSliders } from 'react-icons/fi';
import { MdOutlineFreeBreakfast, MdOutlineHotel } from 'react-icons/md';
import type { RoomAssignment, RoomType } from '../types';
import { formatINR, computeAssignmentCost } from '../lib/occupancy';

interface RoomConfiguratorProps {
  assignments: RoomAssignment[];
  onChangeAssignments: (next: RoomAssignment[]) => void;
  availableRoomTypes: RoomType[];
  totalGuests: { adults: number; children: { age: number; needsBed?: boolean }[] };
}

const MEAL_PLAN_LABELS: Record<string, string> = {
  EP:  'Room Only',
  CP:  'Breakfast Included',
  MAP: 'Breakfast & Dinner',
  AP:  'All Meals Included',
  AI:  'All Inclusive',
};

export default function RoomConfigurator({
  assignments,
  onChangeAssignments,
  availableRoomTypes,
  totalGuests,
}: RoomConfiguratorProps) {
  
  const totalRooms = assignments.length;
  const canAddRoom = totalRooms < 8 && totalRooms < totalGuests.adults;
  const canRemoveRoom = totalRooms > 1;

  // ─── Add/Remove Room Handlers ───────────────────────────────────────────────
  
  const handleAddRoom = () => {
    if (!canAddRoom) return;

    // Find a donor room that has adults > 1 to transfer 1 adult to the new room
    const donorIdx = assignments.findIndex(r => r.adults > 1);
    if (donorIdx === -1) return; // shouldn't happen due to canAddRoom constraint

    const nextAssignments = assignments.map((r, idx) => {
      if (idx === donorIdx) {
        return { ...r, adults: r.adults - 1 };
      }
      return r;
    });

    const newRoom: RoomAssignment = {
      roomType: availableRoomTypes[0],
      adults: 1,
      children: [],
      planIdx: 0,
    };

    onChangeAssignments([...nextAssignments, newRoom]);
  };

  const handleRemoveRoom = (removeIdx: number) => {
    if (!canRemoveRoom) return;

    const targetRoom = assignments[removeIdx];
    const remainingRooms = assignments.filter((_, idx) => idx !== removeIdx);

    // Merge adults and children from the deleted room into the first remaining room
    const nextAssignments = remainingRooms.map((r, idx) => {
      if (idx === 0) {
        return {
          ...r,
          adults: r.adults + targetRoom.adults,
          children: [...r.children, ...targetRoom.children],
        };
      }
      return r;
    });

    onChangeAssignments(nextAssignments);
  };

  // ─── Guest Rebalancing Handlers ─────────────────────────────────────────────
  
  const handleIncrementAdults = (roomIdx: number) => {
    // To increment adults in roomIdx, we must decrement in another room that has adults > 1
    const donorIdx = assignments.findIndex((r, idx) => idx !== roomIdx && r.adults > 1);
    if (donorIdx === -1) return; // No other room can give up an adult

    const nextAssignments = assignments.map((r, idx) => {
      if (idx === roomIdx) {
        return { ...r, adults: r.adults + 1 };
      }
      if (idx === donorIdx) {
        return { ...r, adults: r.adults - 1 };
      }
      return r;
    });

    onChangeAssignments(nextAssignments);
  };

  const handleDecrementAdults = (roomIdx: number) => {
    const targetRoom = assignments[roomIdx];
    if (targetRoom.adults <= 1) return; // A room must have at least 1 adult

    // Decrement from this room, and increment in another room (e.g. the first other room)
    const recipientIdx = assignments.findIndex((_, idx) => idx !== roomIdx);
    if (recipientIdx === -1) return;

    const nextAssignments = assignments.map((r, idx) => {
      if (idx === roomIdx) {
        return { ...r, adults: r.adults - 1 };
      }
      if (idx === recipientIdx) {
        return { ...r, adults: r.adults + 1 };
      }
      return r;
    });

    onChangeAssignments(nextAssignments);
  };

  // ─── Child Reallocation Handlers ────────────────────────────────────────────
  
  const handleMoveChild = (childIdx: number, targetRoomIdx: number) => {
    // Find where the child currently is
    let sourceRoomIdx = -1;
    let targetChildInSourceIdx = -1;

    // Use totalGuests.children to uniquely reference the child by index
    const targetChild = totalGuests.children[childIdx];
    
    // Scan rooms to find the child
    for (let rIdx = 0; rIdx < assignments.length; rIdx++) {
      const cIdx = assignments[rIdx].children.findIndex(c => c.age === targetChild.age);
      if (cIdx !== -1) {
        sourceRoomIdx = rIdx;
        targetChildInSourceIdx = cIdx;
        break;
      }
    }

    if (sourceRoomIdx === -1 || sourceRoomIdx === targetRoomIdx) return;

    const childToMove = assignments[sourceRoomIdx].children[targetChildInSourceIdx];

    const nextAssignments = assignments.map((r, idx) => {
      if (idx === sourceRoomIdx) {
        return {
          ...r,
          children: r.children.filter((_, cIdx) => cIdx !== targetChildInSourceIdx),
        };
      }
      if (idx === targetRoomIdx) {
        return {
          ...r,
          children: [...r.children, childToMove],
        };
      }
      return r;
    });

    onChangeAssignments(nextAssignments);
  };

  const handleToggleBed = (roomIdx: number, childInRoomIdx: number) => {
    const assignment = assignments[roomIdx];
    const nextChildren = assignment.children.map((c, i) => 
      i === childInRoomIdx ? { ...c, needsBed: !c.needsBed } : c
    );
    const nextAssignments = assignments.map((r, idx) => 
      idx === roomIdx ? { ...r, children: nextChildren } : r
    );
    onChangeAssignments(nextAssignments);
  };

  // ─── Room Type & Meal Plan Handlers ──────────────────────────────────────────
  
  const handleChangeRoomType = (roomIdx: number, roomTypeId: string) => {
    const targetType = availableRoomTypes.find(t => t.id === roomTypeId);
    if (!targetType) return;

    const nextAssignments = assignments.map((r, idx) => {
      if (idx === roomIdx) {
        return { ...r, roomType: targetType, planIdx: 0 }; // reset plan to EP (0) when room type changes
      }
      return r;
    });

    onChangeAssignments(nextAssignments);
  };

  const handleChangePlan = (roomIdx: number, planIdx: number) => {
    const nextAssignments = assignments.map((r, idx) => {
      if (idx === roomIdx) {
        return { ...r, planIdx };
      }
      return r;
    });

    onChangeAssignments(nextAssignments);
  };

  return (
    <div className="space-y-6">
      {/* ── Heading ── */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FiSliders className="text-blue-600 w-5 h-5" />
            Configure Your Rooms
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            Manually allocate guests and select room types per room.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddRoom}
          disabled={!canAddRoom}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
        >
          <FiPlus className="w-3.5 h-3.5" /> Add Room
        </button>
      </div>

      {/* ── Rooms Builder ── */}
      <div className="space-y-6">
        {assignments.map((room, roomIdx) => {
          const planIdx = room.planIdx ?? 0;
          const plan = room.roomType.ratePlans?.[planIdx];
          const rates = plan?.rates ?? room.roomType.rates;
          const cost = computeAssignmentCost(room, rates);
          const roomNightlyTotal = cost.adultCost + cost.ebcCost + cost.cnbCost;

          // Capacity check (excluding infants age 0-4)
          const payingPax = room.adults + room.children.filter(c => c.age >= 5).length;
          const isOverCapacity = payingPax > room.roomType.capacity;

          return (
            <div
              key={roomIdx}
              className={`bg-white border rounded-3xl p-6 shadow-sm space-y-5 transition-all ${
                isOverCapacity ? 'border-amber-300 ring-2 ring-amber-50' : 'border-slate-200'
              }`}
            >
              {/* Room Header */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-100 flex-wrap gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-slate-900">
                      Room {roomIdx + 1}
                    </h3>
                    {isOverCapacity && (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        <FiAlertTriangle className="w-3 h-3 text-amber-600" /> Over Capacity
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400 text-[11px] mt-1 font-medium uppercase tracking-wider">
                    Assigned: {room.adults} Adult{room.adults > 1 ? 's' : ''}
                    {room.children.length > 0 && `, ${room.children.length} Child${room.children.length > 1 ? 'ren' : ''}`}
                  </p>
                </div>
                
                <div className="flex items-center gap-4 text-right">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block">Room Rate</span>
                    <span className="text-lg font-black text-slate-900">
                      {formatINR(roomNightlyTotal)}
                    </span>
                    <span className="text-[10px] text-slate-400">/night</span>
                  </div>
                  {canRemoveRoom && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRoom(roomIdx)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      title="Remove Room"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Room Type Selector & Guest Counter Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Room Type Dropdown */}
                <div>
                  <label className="text-slate-700 text-xs font-bold uppercase tracking-wider block mb-2">
                    Room Type
                  </label>
                  <select
                    value={room.roomType.id}
                    onChange={(e) => handleChangeRoomType(roomIdx, e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 shadow-sm"
                  >
                    {availableRoomTypes.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Max {t.capacity} guests)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Adults Counter */}
                <div>
                  <label className="text-slate-700 text-xs font-bold uppercase tracking-wider block mb-2">
                    Adults in Room
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleDecrementAdults(roomIdx)}
                      disabled={room.adults <= 1}
                      className="w-9 h-9 border border-slate-200 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      -
                    </button>
                    <span className="font-bold text-slate-800 text-sm w-8 text-center">{room.adults}</span>
                    <button
                      type="button"
                      onClick={() => handleIncrementAdults(roomIdx)}
                      disabled={assignments.findIndex((r, idx) => idx !== roomIdx && r.adults > 1) === -1}
                      className="w-9 h-9 border border-slate-200 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Meal Plan Pills */}
              {room.roomType.ratePlans && room.roomType.ratePlans.length > 0 && (
                <div className="pt-2">
                  <span className="text-slate-700 text-xs font-bold uppercase tracking-wider block mb-2.5">
                    Meal Plan Choice
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {room.roomType.ratePlans.map((p, pIdx) => {
                      const isSelected = planIdx === pIdx;
                      return (
                        <button
                          key={p.planName}
                          type="button"
                          onClick={() => handleChangePlan(roomIdx, pIdx)}
                          className={`flex items-center gap-2 border rounded-xl px-3 py-2 text-left transition-all ${
                            isSelected
                              ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-sm ring-1 ring-blue-100'
                              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-600'
                          }`}
                        >
                          <div className={`p-1 rounded-md shrink-0 ${
                            p.includesBreakfast ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {p.includesBreakfast ? <MdOutlineFreeBreakfast className="w-3.5 h-3.5" /> : <MdOutlineHotel className="w-3.5 h-3.5" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate leading-tight">{p.planName}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5 truncate">{MEAL_PLAN_LABELS[p.mealPlan] ?? p.mealPlan}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Child Bed Configurations inside Room */}
              {room.children.filter(c => c.age >= 5).length > 0 && (
                <div className="pt-2 space-y-2">
                  <span className="text-slate-700 text-xs font-bold uppercase tracking-wider block">
                    Child Bed Configuration
                  </span>
                  {room.children.map((child, childInRoomIdx) => {
                    if (child.age < 5) return null; // skip infants
                    return (
                      <div
                        key={childInRoomIdx}
                        className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 shadow-sm"
                      >
                        <div>
                          <p className="text-slate-700 text-xs font-semibold">
                            Child (Age {child.age})
                          </p>
                          <p className="text-[9px] text-slate-400 mt-0.5">
                            {child.needsBed ? 'Extra bed charge applies (EBC)' : 'Shares bed with parents (CNB)'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleBed(roomIdx, childInRoomIdx)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                            child.needsBed ? 'bg-blue-600' : 'bg-slate-300'
                          }`}
                          role="switch"
                          aria-checked={child.needsBed}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
                              child.needsBed ? 'translate-x-4' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Child Allocation Grid (Rendered if kids > 0) ── */}
      {totalGuests.children.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
              Children Room Placement
            </h3>
            <p className="text-slate-400 text-xs mt-0.5">
              Select which room each child stays in (ages 0-4 stay free).
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {totalGuests.children.map((child, childIdx) => {
              // Find which room index this child is currently in
              let currentRoomIdx = 0;
              for (let rIdx = 0; rIdx < assignments.length; rIdx++) {
                if (assignments[rIdx].children.some(c => c.age === child.age)) {
                  currentRoomIdx = rIdx;
                  break;
                }
              }

              return (
                <div key={childIdx} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 flex-wrap gap-2">
                  <div>
                    <span className="text-slate-800 text-xs font-bold block">
                      Child {childIdx + 1} (Age {child.age})
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {child.age <= 4 ? 'Free Infant' : 'Child rate applies'}
                    </span>
                  </div>

                  <div className="flex gap-1.5 flex-wrap">
                    {assignments.map((_, rIdx) => {
                      const isActive = currentRoomIdx === rIdx;
                      return (
                        <button
                          key={rIdx}
                          type="button"
                          onClick={() => handleMoveChild(childIdx, rIdx)}
                          className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border transition-all ${
                            isActive
                              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          Room {rIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
