import { useState, useRef, useEffect } from 'react';
import { FiChevronDown, FiPlus, FiMinus, FiX } from 'react-icons/fi';
import type { RoomOccupancy } from '../types';

// ─── Room rules ───────────────────────────────────────────────────────────────
export const ROOM_RULES = {
  MIN_ADULTS:      1,
  MAX_ADULTS:      3,
  MAX_CHILDREN:    3,
  MAX_PAX_PER_ROOM: 4,
  MAX_ROOMS:       8,
} as const;

function roomPax(room: RoomOccupancy): number {
  return room.adults + room.childrenAges.length;
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface OccupancyPickerProps {
  occupancy: RoomOccupancy[];
  onChange: (occupancy: RoomOccupancy[]) => void;
  maxRooms?: number;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function OccupancyPicker({
  occupancy,
  onChange,
  maxRooms = ROOM_RULES.MAX_ROOMS,
}: OccupancyPickerProps) {
  const [open, setOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const totalRooms    = occupancy.length;
  const totalAdults   = occupancy.reduce((s, r) => s + r.adults, 0);
  const totalChildren = occupancy.reduce((s, r) => s + r.childrenAges.length, 0);

  const updateRoom = (i: number, next: RoomOccupancy) => {
    const arr = [...occupancy];
    arr[i] = next;
    onChange(arr);
  };

  const addRoom = () => {
    if (totalRooms < maxRooms) {
      const next = [...occupancy, { adults: 1, childrenAges: [] }];
      onChange(next);
      setEditingRoom(next.length - 1);
    }
  };

  const removeRoom = (i: number) => {
    if (occupancy.length <= 1) return;
    const next = occupancy.filter((_, idx) => idx !== i);
    onChange(next);
    setEditingRoom(Math.min(editingRoom, next.length - 1));
  };

  const summaryLabel = () => {
    let s = `${totalRooms} Room${totalRooms > 1 ? 's' : ''}, ${totalAdults} Adult${totalAdults !== 1 ? 's' : ''}`;
    if (totalChildren > 0) s += `, ${totalChildren} Child${totalChildren !== 1 ? 'ren' : ''}`;
    return s;
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-left focus:outline-none"
      >
        <span className="text-slate-800 text-sm font-semibold truncate">
          {summaryLabel()}
        </span>
        <FiChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ml-2 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute top-[calc(100%+12px)] left-0 z-50 w-[400px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        >
          {/* Scrollable room list */}
          <div className="max-h-[480px] overflow-y-auto">
            {occupancy.map((room, roomIdx) => {
              const pax       = roomPax(room);
              const full      = pax >= ROOM_RULES.MAX_PAX_PER_ROOM;
              const isEditing = editingRoom === roomIdx;

              return (
                <div key={roomIdx}>
                  {/* Max pax banner */}
                  {full && isEditing && (
                    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
                      <span className="text-amber-700 text-sm">
                        Maximum <strong>4 guests</strong> allowed in this room
                      </span>
                    </div>
                  )}

                  <div className="px-4 pt-4 pb-3">
                    {/* Room header */}
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
                          Room {roomIdx + 1}
                        </p>
                        {!isEditing && (
                          <p className="text-slate-700 text-sm font-semibold mt-0.5">
                            {room.adults} Adult{room.adults !== 1 ? 's' : ''}
                            {room.childrenAges.length > 0 &&
                              `, ${room.childrenAges.length} Child${room.childrenAges.length !== 1 ? 'ren' : ''}`}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {!isEditing ? (
                          <button
                            type="button"
                            onClick={() => setEditingRoom(roomIdx)}
                            className="text-blue-600 text-sm font-semibold hover:underline"
                          >
                            Edit
                          </button>
                        ) : (
                          occupancy.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeRoom(roomIdx)}
                              className="flex items-center gap-1 text-slate-400 text-sm font-semibold hover:text-red-500 transition-colors uppercase tracking-wide"
                            >
                              <FiX className="w-3.5 h-3.5" /> Remove
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Expanded editing controls */}
                    {isEditing && (
                      <div className="space-y-4">
                        {/* Adults + Children row */}
                        <div className="grid grid-cols-2 gap-3">
                          {/* Adults */}
                          <div>
                            <p className="text-slate-700 text-sm font-semibold mb-0.5">Adults</p>
                            <p className="text-slate-400 text-xs mb-2">Above 12 Years</p>
                            <Counter
                              value={room.adults}
                              onDecrement={() =>
                                updateRoom(roomIdx, {
                                  ...room,
                                  adults: Math.max(ROOM_RULES.MIN_ADULTS, room.adults - 1),
                                })
                              }
                              onIncrement={() => {
                                if (room.adults < ROOM_RULES.MAX_ADULTS && !full)
                                  updateRoom(roomIdx, { ...room, adults: room.adults + 1 });
                              }}
                              disableDec={room.adults <= ROOM_RULES.MIN_ADULTS}
                              disableInc={room.adults >= ROOM_RULES.MAX_ADULTS || full}
                            />
                          </div>

                          {/* Children */}
                          <div>
                            <p className="text-slate-700 text-sm font-semibold mb-0.5">Children</p>
                            <p className="text-slate-400 text-xs mb-2">Below 12 Years</p>
                            <Counter
                              value={room.childrenAges.length}
                              onDecrement={() => {
                                if (room.childrenAges.length === 0) return;
                                const ages = [...room.childrenAges];
                                const needsBed = [...(room.childrenNeedBed || [])];
                                ages.pop();
                                needsBed.pop();
                                updateRoom(roomIdx, { ...room, childrenAges: ages, childrenNeedBed: needsBed });
                              }}
                              onIncrement={() => {
                                if (room.childrenAges.length < ROOM_RULES.MAX_CHILDREN && !full) {
                                  updateRoom(roomIdx, {
                                    ...room,
                                    childrenAges: [...room.childrenAges, 2],
                                    childrenNeedBed: [...(room.childrenNeedBed || []), false],
                                  });
                                }
                              }}
                              disableDec={room.childrenAges.length === 0}
                              disableInc={room.childrenAges.length >= ROOM_RULES.MAX_CHILDREN || full}
                            />
                          </div>
                        </div>

                        {/* Child age pickers */}
                        {room.childrenAges.length > 0 && (
                          <div className="space-y-3">
                            <div>
                              <p className="text-slate-700 text-sm font-semibold">Child Age Needed</p>
                              <p className="text-slate-400 text-xs mt-0.5">
                                Select child's age as on the last day of travel
                              </p>
                            </div>
                            {room.childrenAges.map((age, cIdx) => (
                              <div
                                key={cIdx}
                                className="bg-slate-50 border border-slate-200 rounded-xl p-3"
                              >
                                <div className="flex items-center justify-between mb-2.5">
                                  <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider">
                                    Child {cIdx + 1} Age
                                  </p>
                                  <span className="text-slate-400 text-[10px] font-medium bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                                    {age <= 5 ? 'Free' : age >= 12 ? 'Adult Rate' : 'Child Rate'}
                                  </span>
                                </div>

                                {/* Age pills */}
                                <AgePillRow
                                  selected={age}
                                  onChange={(a) => {
                                    const ages = [...room.childrenAges];
                                    const needsBed = [...(room.childrenNeedBed || [])];
                                    ages[cIdx] = a;
                                    if (needsBed[cIdx] === undefined) {
                                      needsBed[cIdx] = a >= 5;
                                    } else if (a < 5) {
                                      needsBed[cIdx] = false;
                                    }
                                    updateRoom(roomIdx, { ...room, childrenAges: ages, childrenNeedBed: needsBed });
                                  }}
                                />

                                {/* Extra bed toggle (age 5–11 only) */}
                                {age >= 5 && age < 12 && (
                                  <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                                    <div>
                                      <p className="text-slate-700 text-xs font-semibold">Require Extra Bed?</p>
                                      <p className="text-slate-400 text-[10px] mt-0.5">Rollaway bed will be provided</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const needsBed = [...(room.childrenNeedBed || [])];
                                        needsBed[cIdx] = !needsBed[cIdx];
                                        updateRoom(roomIdx, { ...room, childrenNeedBed: needsBed });
                                      }}
                                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                                        room.childrenNeedBed?.[cIdx] ? 'bg-blue-600' : 'bg-slate-300'
                                      }`}
                                      role="switch"
                                      aria-checked={room.childrenNeedBed?.[cIdx]}
                                    >
                                      <span
                                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
                                          room.childrenNeedBed?.[cIdx] ? 'translate-x-4' : 'translate-x-0.5'
                                        }`}
                                      />
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Divider */}
                  {roomIdx < occupancy.length - 1 && (
                    <div className="border-t border-slate-100 mx-4" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50">
            <button
              type="button"
              onClick={addRoom}
              disabled={totalRooms >= maxRooms}
              className="flex items-center gap-1.5 border border-blue-300 text-blue-600 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <FiPlus className="w-4 h-4" /> Add Room
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Counter button group ─────────────────────────────────────────────────────
function Counter({
  value, onDecrement, onIncrement, disableDec, disableInc,
}: {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  disableDec: boolean;
  disableInc: boolean;
}) {
  return (
    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden w-fit">
      <button
        type="button"
        onClick={onDecrement}
        disabled={disableDec}
        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-r border-slate-200"
      >
        <FiMinus className="w-3.5 h-3.5" />
      </button>
      <span className="text-slate-800 font-bold text-sm w-10 text-center tabular-nums">
        {String(value).padStart(2, '0')}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={disableInc}
        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-l border-slate-200"
      >
        <FiPlus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── Age pill row ─────────────────────────────────────────────────────────────
function AgePillRow({ selected, onChange }: { selected: number; onChange: (age: number) => void }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
      {Array.from({ length: 12 }, (_, i) => i).map((age) => (
        <button
          key={age}
          type="button"
          onClick={() => onChange(age)}
          className={`shrink-0 w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
            selected === age
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-500 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          {age}
        </button>
      ))}
    </div>
  );
}
