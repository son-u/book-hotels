import { FiUsers, FiCheck, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { MdOutlineFreeBreakfast, MdOutlineHotel } from 'react-icons/md';
import type { RoomType, RatePlan } from '../types';
import { formatINR } from '../lib/occupancy';

interface RoomCardProps {
  room: RoomType;
  isSelected: boolean;
  selectedPlanIdx: number;
  onSelectPlan: (planIdx: number) => void;
  /** Max headcount in any single room from current occupancy (adults + all children) */
  maxPaxInAnyRoom: number;
}

const MEAL_PLAN_LABELS: Record<string, string> = {
  EP:  'Room Only · No meals included',
  CP:  'Continental Plan · Breakfast included',
  MAP: 'Modified American Plan · Breakfast & Dinner',
  AP:  'American Plan · All meals included',
  AI:  'All Inclusive · Meals & beverages',
};

export default function RoomCard({
  room, isSelected, selectedPlanIdx, onSelectPlan, maxPaxInAnyRoom,
}: RoomCardProps) {
  const hasPlans = room.ratePlans && room.ratePlans.length > 0;

  // Capacity check: total headcount in any room exceeds this room's physical limit
  const isOverCapacity = maxPaxInAnyRoom > room.capacity;

  const handleClick = (planIdx: number) => {
    if (!isOverCapacity) onSelectPlan(planIdx);
  };

  return (
    <div
      className={`bg-white border rounded-2xl overflow-hidden transition-all ${
        isOverCapacity
          ? 'border-slate-200 opacity-60'
          : isSelected
          ? 'border-blue-400 ring-2 ring-blue-100 shadow-md'
          : 'border-slate-200 hover:border-blue-300 hover:shadow-sm'
      }`}
    >
      {/* ── Capacity exceeded banner ─────────────────────────────── */}
      {isOverCapacity && (
        <div className="flex items-center gap-2.5 bg-red-50 border-b border-red-200 px-5 py-3">
          <FiAlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <p className="text-xs font-semibold text-red-700">
            Not available — room capacity is {room.capacity} guest{room.capacity > 1 ? 's' : ''}.
            Reduce guests or choose a larger room.
          </p>
        </div>
      )}

      {/* ── Room Header ──────────────────────────────────────────── */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`text-base font-bold ${isOverCapacity ? 'text-slate-400' : 'text-slate-900'}`}>
                {room.name}
              </h3>
              {isSelected && !isOverCapacity && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-200 rounded-full px-2.5 py-0.5">
                  <FiCheckCircle className="w-3 h-3" /> Selected
                </span>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-slate-400 text-xs mt-1.5">
              <FiUsers className={`w-3.5 h-3.5 ${isOverCapacity ? 'text-red-400' : 'text-blue-500'}`} />
              Max {room.capacity} Guest{room.capacity > 1 ? 's' : ''}
            </p>
          </div>

          {/* Breakfast badge */}
          {hasPlans && !isOverCapacity && room.ratePlans!.some((p: RatePlan) => p.includesBreakfast) && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-3 py-1">
              <MdOutlineFreeBreakfast className="w-3.5 h-3.5" /> Breakfast Available
            </span>
          )}
        </div>

        {/* Room image */}
        {room.imageUrl && (
          <div className="mt-4 w-full h-40 rounded-xl overflow-hidden bg-slate-100">
            <img
              src={room.imageUrl}
              alt={room.name}
              className={`w-full h-full object-cover ${isOverCapacity ? 'grayscale' : ''}`}
            />
          </div>
        )}

        {/* Features */}
        {room.features.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-y-2 gap-x-4">
            {room.features.map((f) => (
              <p key={f} className="flex items-start gap-2 text-sm text-slate-600">
                <FiCheck className={`w-4 h-4 shrink-0 mt-0.5 ${isOverCapacity ? 'text-slate-300' : 'text-blue-500'}`} />
                {f}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* ── Rate Plans ───────────────────────────────────────────── */}
      {isOverCapacity ? (
        /* Locked state — show greyed plans but no click */
        <div className="px-5 py-4 text-center">
          <p className="text-slate-400 text-xs">
            Adjust your guest count to see available rates
          </p>
        </div>
      ) : hasPlans ? (
        <div className="divide-y divide-slate-100">
          {room.ratePlans!.map((plan: RatePlan, idx: number) => {
            const active = isSelected && selectedPlanIdx === idx;
            return (
              <div
                key={plan.planName}
                onClick={() => handleClick(idx)}
                className={`flex items-center justify-between gap-4 px-5 py-4 cursor-pointer transition-colors ${
                  active ? 'bg-blue-50' : 'hover:bg-slate-50'
                }`}
              >
                {/* Radio + Plan identity */}
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      active ? 'border-blue-600' : 'border-slate-300'
                    }`}
                  >
                    {active && <div className="w-2 h-2 bg-blue-600 rounded-full" />}
                  </div>

                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        plan.includesBreakfast
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {plan.includesBreakfast
                        ? <MdOutlineFreeBreakfast className="w-4 h-4" />
                        : <MdOutlineHotel className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{plan.planName}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {MEAL_PLAN_LABELS[plan.mealPlan] ?? plan.mealPlan}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Price */}
                <div className="text-right shrink-0">
                  <p className="text-lg font-bold text-slate-900 leading-none">
                    {formatINR(plan.rates.double)}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">per room / night</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* No rate plans — base rate */
        <div
          onClick={() => handleClick(0)}
          className={`flex items-center justify-between gap-4 px-5 py-4 cursor-pointer transition-colors ${
            isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center">
              <MdOutlineHotel className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Room Only</p>
              <p className="text-[11px] text-slate-400">No meals included</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-lg font-bold text-slate-900 leading-none">{formatINR(room.rates.double)}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">per room / night</p>
          </div>
        </div>
      )}
    </div>
  );
}
