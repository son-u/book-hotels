import { FiCalendar, FiBriefcase, FiUsers, FiInfo } from 'react-icons/fi';
import { BsWhatsapp } from 'react-icons/bs';
import type { SearchState, RoomAssignment } from '../types';
import { formatINR, computeAssignmentCost, calcRoomsCost } from '../lib/occupancy';

interface PricingSidebarProps {
  search: SearchState;
  assignments: RoomAssignment[];
  nights: number;
}

export default function PricingSidebar({
  search,
  assignments,
  nights,
}: PricingSidebarProps) {
  const { checkin, checkout } = search;

  const rooms = assignments.length;
  const totalAdults = assignments.reduce((s, a) => s + a.adults, 0);
  const totalChildren = assignments.reduce((s, a) => s + a.children.length, 0);

  const totalCost = calcRoomsCost(assignments, nights || 1);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm sticky top-[80px] space-y-5">
      {/* ── Price Header ── */}
      <div className="bg-blue-50 border-b border-blue-100 px-6 py-5">
        {assignments.length === 0 ? (
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold block mb-1">
              Estimated Total
            </span>
            <div className="flex items-end gap-1.5">
              <span className="text-2xl font-black text-slate-900 leading-none">
                {formatINR(0)}
              </span>
              <span className="text-slate-400 text-xs pb-0.5">/night</span>
            </div>
            <p className="text-blue-500 text-[10px] flex items-center gap-1.5 mt-2 font-semibold">
              <FiInfo className="w-3.5 h-3.5" /> Please specify guests to calculate price
            </p>
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold">
                Estimated Total
              </span>
            </div>
            <div className="flex items-end gap-1.5 mt-1.5">
              <span className="text-3xl font-black text-slate-900 leading-none">
                {formatINR(totalCost)}
              </span>
              <span className="text-slate-400 text-xs pb-0.5">
                {nights ? `for ${nights} night${nights > 1 ? 's' : ''}` : '/night'}
              </span>
            </div>
            <p className="text-slate-400 text-[10px] flex items-center gap-1.5 mt-2 font-medium">
              <FiInfo className="w-3.5 h-3.5" /> Excludes local taxes & fees
            </p>
          </div>
        )}
      </div>

      {/* ── Date & Stay Summary ── */}
      <div className="px-6 space-y-4">
        {checkin && checkout && (
          <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden p-1">
            <div className="px-3 py-2.5 text-center">
              <p className="text-[9px] text-slate-400 uppercase tracking-widest font-extrabold">Check-in</p>
              <p className="text-slate-800 font-bold text-xs mt-0.5">
                {new Date(checkin).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </p>
            </div>
            <div className="px-3 py-2.5 text-center border-l border-slate-200 font-semibold">
              <p className="text-[9px] text-slate-400 uppercase tracking-widest font-extrabold">Check-out</p>
              <p className="text-slate-800 font-bold text-xs mt-0.5">
                {new Date(checkout).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </p>
            </div>
          </div>
        )}

        {/* Stay metrics summary */}
        {assignments.length > 0 && (
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium py-1 border-b border-slate-100">
            <span className="flex items-center gap-1">
              <FiCalendar className="w-3.5 h-3.5 text-blue-500" />
              {nights ? `${nights} Night${nights > 1 ? 's' : ''}` : '1 Night'}
            </span>
            <span className="flex items-center gap-1">
              <FiBriefcase className="w-3.5 h-3.5 text-blue-500" />
              {rooms} Room{rooms > 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1">
              <FiUsers className="w-3.5 h-3.5 text-blue-500" />
              {totalAdults} Adult{totalAdults !== 1 ? 's' : ''}
              {totalChildren > 0 && ` · ${totalChildren} Child${totalChildren > 1 ? 'ren' : ''}`}
            </span>
          </div>
        )}

        {/* ── Per-Room Price Breakdowns ── */}
        {assignments.length > 0 && (
          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Room Pricing Detail
            </p>
            {assignments.map((room, roomIdx) => {
              const planIdx = room.planIdx ?? 0;
              const plan = room.roomType.ratePlans?.[planIdx];
              const rates = plan?.rates ?? room.roomType.rates;
              const cost = computeAssignmentCost(room, rates);
              const roomNightlyTotal = cost.adultCost + cost.ebcCost + cost.cnbCost;
              const baseOccupancy = room.roomType.baseOccupancy ?? 2;

              return (
                <div key={roomIdx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2">
                  <div className="flex justify-between items-start border-b border-slate-200 pb-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest">
                        Room {roomIdx + 1}
                      </p>
                      <h5 className="font-bold text-slate-800 text-xs truncate">
                        {room.roomType.name}
                      </h5>
                      <p className="text-slate-400 text-[9px] truncate">
                        {plan?.planName ?? 'Base Rate'} ({plan?.mealPlan ?? 'EP'})
                      </p>
                    </div>
                    <span className="text-slate-800 font-bold text-xs shrink-0">
                      {formatINR(roomNightlyTotal * (nights || 1))}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[10px] text-slate-500">
                    <div className="flex justify-between">
                      <span>
                        {room.adults === 1 && rates.single ? (
                          `1 Adult (SGL Rate)`
                        ) : (
                          `${Math.min(room.adults, baseOccupancy)} Adult${Math.min(room.adults, baseOccupancy) > 1 ? 's' : ''} (DBL Rate)`
                        )}
                      </span>
                      <span>
                        {room.adults === 1 && rates.single
                          ? formatINR(rates.single * (nights || 1))
                          : formatINR(rates.double * (nights || 1))}
                      </span>
                    </div>

                    {room.adults > baseOccupancy && rates.extraAdult && (
                      <div className="flex justify-between text-slate-600 font-medium">
                        <span>{room.adults - baseOccupancy} Extra Adult (EBA)</span>
                        <span>{formatINR(rates.extraAdult * (room.adults - baseOccupancy) * (nights || 1))}</span>
                      </div>
                    )}

                    {room.children.map((child, cIdx) => {
                      if (child.age <= 4) {
                        return (
                          <div key={cIdx} className="flex justify-between text-green-600 font-medium">
                            <span>Child {cIdx + 1} (Age {child.age}) · Infant</span>
                            <span>Free</span>
                          </div>
                        );
                      }
                      const charge = child.needsBed ? rates.extraChild : rates.childNoBed;
                      const typeLabel = child.needsBed ? 'Extra Bed' : 'Sharing Bed';
                      return (
                        <div key={cIdx} className="flex justify-between">
                          <span>
                            Child {cIdx + 1} (Age {child.age}) · {typeLabel}
                          </span>
                          <span>{formatINR((charge ?? 0) * (nights || 1))}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Total Cost Card ── */}
        {assignments.length > 0 && (
          <div className="bg-blue-600 text-white rounded-2xl p-4 space-y-1.5 shadow-sm">
            <div className="flex justify-between items-center text-xs font-semibold opacity-90">
              <span>Estimated Total ({rooms} room{rooms > 1 ? 's' : ''} × {nights || 1} night{nights > 1 ? 's' : ''})</span>
              <span>{formatINR(totalCost)}</span>
            </div>
            <p className="text-[9px] opacity-75 leading-tight">
              Taxes and service fees calculated during check-out. Cancellation policy applies.
            </p>
          </div>
        )}

        {/* ── WhatsApp CTA ── */}
        <div className="pt-2 pb-5">
          <button className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold bg-[#25D366] text-white hover:bg-[#1ebe5d] shadow-md hover:shadow-lg active:scale-95 transition-all">
            <BsWhatsapp className="w-4 h-4" />
            Enquire on WhatsApp
          </button>
          <p className="text-center text-slate-400 text-[10px] mt-2 font-medium">
            Confirm combinations directly · Instant booking support
          </p>
        </div>
      </div>
    </div>
  );
}
