import { useMemo } from 'react';
import { FiCalendar, FiBriefcase, FiUsers, FiCheckCircle, FiInfo, FiAlertCircle, FiX } from 'react-icons/fi';
import { BsWhatsapp } from 'react-icons/bs';
import type { Hotel, SearchState, SelectedRoom } from '../types';
import { getChildCounts, calcNights, computeRoomCost, formatINR } from '../lib/occupancy';

interface PricingSidebarProps {
  hotel: Hotel;
  search: SearchState;
  selectedRoom: SelectedRoom | null;
  onClearSelection: () => void;
}

export default function PricingSidebar({ hotel, search, selectedRoom, onClearSelection }: PricingSidebarProps) {

  // ── Single memo: all pricing derived from root props only ──────────────────
  // Deps are ONLY the actual prop references: search, selectedRoom, hotel.
  // Nothing derived outside this block so there are zero stale-closure risks.
  const pricing = useMemo(() => {
    const { checkin, checkout, occupancy } = search;
    const nights = calcNights(checkin, checkout);
    const rooms  = occupancy.length;
    const totalAdults = occupancy.reduce((s, r) => s + r.adults, 0);
    const childCounts = getChildCounts(occupancy);

    // Resolve selected room & rate plan
    const selectedRoomObj = selectedRoom
      ? hotel.roomTypes.find((r) => r.id === selectedRoom.roomId) ?? null
      : null;
    const activePlan  = selectedRoomObj?.ratePlans?.[selectedRoom?.planIdx ?? 0] ?? null;
    const activeRates = activePlan?.rates ?? selectedRoomObj?.rates ?? null;
    const baseRate    = activeRates?.double ?? hotel.roomTypes[0]?.rates.double ?? 0;

    // Capacity check: max headcount in any single room vs selected room's capacity
    const maxPaxInAnyRoom = Math.max(...occupancy.map(r => r.adults + r.childrenAges.length));
    const isOverCapacity = selectedRoomObj
      ? maxPaxInAnyRoom > selectedRoomObj.capacity
      : false;

    // Compute stay breakdown only when room selected, dates set, capacity not exceeded
    let computedStay: {
      roomTotal: number;
      cnbTotal: number;
      ebcTotal: number;
      cnbRateDisplay: number;
      ebcRateDisplay: number;
      grandTotal: number;
    } | null = null;

    if (activeRates && nights && !isOverCapacity) {
      const baseOcc = selectedRoomObj?.baseOccupancy ?? 2;
      let adultTotal = 0, ebcTotal = 0, cnbTotal = 0;

      for (const room of occupancy) {
        const b = computeRoomCost(room, activeRates, baseOcc);
        adultTotal += b.adultCost;
        ebcTotal   += b.ebcCost;
        cnbTotal   += b.cnbCost;
      }

      computedStay = {
        roomTotal:      adultTotal * nights,
        ebcTotal:       ebcTotal   * nights,
        cnbTotal:       cnbTotal   * nights,
        ebcRateDisplay: activeRates.extraChild ?? 0,
        cnbRateDisplay: activeRates.childNoBed ?? 0,
        grandTotal:     (adultTotal + ebcTotal + cnbTotal) * nights,
      };
    }

    return {
      checkin, checkout, nights, rooms, totalAdults,
      childCounts,
      selectedRoomObj, activePlan, activeRates, baseRate,
      computedStay,
      isOverCapacity,
      maxPaxInAnyRoom,
    };
  }, [search, selectedRoom, hotel]); // ← only real props, never derived values

  const {
    checkin, checkout, nights, rooms, totalAdults,
    childCounts: { infants, ebc, cnb },
    selectedRoomObj, activePlan, baseRate,
    computedStay, isOverCapacity,
  } = pricing;

  const payingKids = ebc + cnb;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm sticky top-[80px]">

      {/* ── Price header ──────────────────────────────────────────────── */}
      <div className="bg-blue-50 border-b border-blue-100 px-5 py-4">
        {!selectedRoom ? (
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Starting from</p>
            <div className="flex items-end gap-1.5">
              <span className="text-2xl font-bold text-slate-900 leading-none">
                {formatINR(baseRate)}
              </span>
              <span className="text-slate-400 text-sm pb-0.5">/room/night</span>
            </div>
            <p className="text-blue-500 text-xs flex items-center gap-1 mt-1.5">
              <FiInfo className="w-3 h-3" /> Select a room below to see pricing
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">
              {activePlan?.planName ?? 'Base Rate'}
            </p>
            <div className="flex items-end gap-1.5">
              <span className="text-2xl font-bold text-slate-900 leading-none">
                {formatINR(baseRate)}
              </span>
              <span className="text-slate-400 text-sm pb-0.5">/room/night</span>
            </div>
            <p className="text-slate-400 text-xs flex items-center gap-1 mt-1.5">
              <FiInfo className="w-3 h-3" /> Excludes taxes &amp; fees
            </p>
          </div>
        )}
      </div>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="p-5 space-y-4">

        {/* Date chip */}
        {checkin && checkout && (
          <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 text-center">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Check-in</p>
              <p className="text-slate-800 font-semibold text-sm mt-0.5">
                {new Date(checkin).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </p>
            </div>
            <div className="px-4 py-3 text-center border-l border-slate-200">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Check-out</p>
              <p className="text-slate-800 font-semibold text-sm mt-0.5">
                {new Date(checkout).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </p>
            </div>
          </div>
        )}

        {/* Stay summary */}
        {nights && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <FiCalendar className="w-3.5 h-3.5 text-blue-500" />
              {nights} night{nights > 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1.5">
              <FiBriefcase className="w-3.5 h-3.5 text-blue-500" />
              {rooms} room{rooms > 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1.5">
              <FiUsers className="w-3.5 h-3.5 text-blue-500" />
              {totalAdults} adult{totalAdults !== 1 ? 's' : ''}
              {payingKids > 0 && ` · ${payingKids} child${payingKids > 1 ? 'ren' : ''}`}
            </span>
          </div>
        )}

        {/* Selected room chip + Clear button */}
        {selectedRoomObj && (
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5">
            <FiCheckCircle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800 truncate">{selectedRoomObj.name}</p>
              {activePlan && (
                <p className="text-[10px] text-slate-400 truncate">{activePlan.planName}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              title="Clear selection"
              className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-500 transition-colors shrink-0 ml-1"
            >
              <FiX className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        )}

        {/* Over-capacity warning */}
        {isOverCapacity && selectedRoomObj && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-3 py-3">
            <FiAlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 font-medium">
              Guest count exceeds capacity for <span className="font-bold">{selectedRoomObj.name}</span> (max {selectedRoomObj.capacity}).
              Clear selection and choose a larger room.
            </p>
          </div>
        )}

        {/* Price breakdown */}
        {computedStay ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
            {/* Room cost row */}
            <div className="flex justify-between">
              <span className="text-slate-500">
                Room cost ({rooms} room{rooms > 1 ? 's' : ''} × {nights} night{nights! > 1 ? 's' : ''})
              </span>
              <span className="text-slate-800 font-semibold">{formatINR(computedStay.roomTotal)}</span>
            </div>

            {/* CNB row — child sharing bed, no extra bed charge */}
            {cnb > 0 && computedStay.cnbTotal > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {cnb} Child{cnb > 1 ? 'ren' : ''} (No Bed) @ {formatINR(computedStay.cnbRateDisplay)}/night
                </span>
                <span className="text-slate-800 font-semibold">{formatINR(computedStay.cnbTotal)}</span>
              </div>
            )}

            {/* EBC row — child with extra rollaway bed */}
            {ebc > 0 && computedStay.ebcTotal > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {ebc} Child{ebc > 1 ? 'ren' : ''} (Extra Bed) @ {formatINR(computedStay.ebcRateDisplay)}/night
                </span>
                <span className="text-slate-800 font-semibold">{formatINR(computedStay.ebcTotal)}</span>
              </div>
            )}

            {/* Infant row — always free */}
            {infants > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">{infants} Infant{infants > 1 ? 's' : ''} (0–5 yrs)</span>
                <span className="text-green-600 font-semibold">Free</span>
              </div>
            )}

            {/* Total */}
            <div className="border-t border-slate-200 pt-2 flex justify-between font-semibold">
              <span className="text-slate-800">Estimated Total</span>
              <span className="text-blue-600 text-sm">{formatINR(computedStay.grandTotal)}</span>
            </div>
            <p className="text-slate-400 text-[10px] pt-0.5">Excl. taxes &amp; fees · Subject to availability</p>
          </div>
        ) : selectedRoom && !nights ? (
          /* Room selected but no dates */
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
            <p className="text-slate-400 text-xs">Select check-in &amp; check-out dates to see total</p>
          </div>
        ) : !selectedRoom ? (
          /* No room selected */
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
            <p className="text-slate-400 text-xs">Select a room below to see total cost</p>
          </div>
        ) : null}

        {/* CTA */}
        <div className="pt-1">
          <button className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold bg-[#25D366] text-white hover:bg-[#1ebe5d] shadow-sm transition-all">
            <BsWhatsapp className="w-4 h-4" />
            Enquire on WhatsApp
          </button>
          <p className="text-center text-slate-400 text-[11px] mt-2">
            No credit card required · Usually reply in 5 mins
          </p>
        </div>

      </div>
    </div>
  );
}
