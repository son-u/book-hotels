import { useState, useRef, useEffect } from 'react';
import { FiChevronDown, FiPlus, FiMinus } from 'react-icons/fi';
import type { GuestRequirement } from '../types';

// ─── Props ────────────────────────────────────────────────────────────────────
interface OccupancyPickerProps {
  value: GuestRequirement;
  onChange: (value: GuestRequirement) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function OccupancyPicker({ value, onChange }: OccupancyPickerProps) {
  const [open, setOpen] = useState(false);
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

  const summaryLabel = () => {
    let s = `${value.adults} Adult${value.adults !== 1 ? 's' : ''}`;
    if (value.children.length > 0) {
      s += `, ${value.children.length} Child${value.children.length !== 1 ? 'ren' : ''}`;
    }
    return s;
  };

  const updateAdults = (adults: number) => {
    onChange({ ...value, adults });
  };

  const updateChildrenCount = (count: number) => {
    const current = [...value.children];
    if (count > current.length) {
      // Add new children (default age 2)
      const diff = count - current.length;
      for (let i = 0; i < diff; i++) {
        current.push({ age: 2, needsBed: false });
      }
    } else if (count < current.length) {
      // Remove children from end
      current.splice(count);
    }
    onChange({ ...value, children: current });
  };

  const updateChildAge = (idx: number, age: number) => {
    const children = [...value.children];
    children[idx] = { ...children[idx], age, needsBed: age >= 5 ? children[idx].needsBed ?? false : false };
    onChange({ ...value, children });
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
          className="absolute top-[calc(100%+12px)] left-0 z-50 w-[380px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        >
          <div className="p-5 space-y-5 max-h-[480px] overflow-y-auto">
            {/* Adults Row */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-800 text-sm font-semibold">Adults</p>
                <p className="text-slate-400 text-xs mt-0.5">Aged 12 and above</p>
              </div>
              <Counter
                value={value.adults}
                onDecrement={() => updateAdults(Math.max(1, value.adults - 1))}
                onIncrement={() => updateAdults(Math.min(24, value.adults + 1))}
                disableDec={value.adults <= 1}
                disableInc={value.adults >= 24}
              />
            </div>

            {/* Children Row */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-800 text-sm font-semibold">Children</p>
                <p className="text-slate-400 text-xs mt-0.5">Aged 0 to 11</p>
              </div>
              <Counter
                value={value.children.length}
                onDecrement={() => updateChildrenCount(Math.max(0, value.children.length - 1))}
                onIncrement={() => updateChildrenCount(Math.min(10, value.children.length + 1))}
                disableDec={value.children.length <= 0}
                disableInc={value.children.length >= 10}
              />
            </div>

            {/* Child Ages List */}
            {value.children.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <p className="text-slate-800 text-xs font-semibold uppercase tracking-wider">
                  Child Age Requirements
                </p>
                <p className="text-slate-400 text-[11px] -mt-2">
                  Select age on date of travel (ages 0-4 stay free)
                </p>
                {value.children.map((child, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-slate-700 text-xs font-bold uppercase tracking-wider">
                        Child {idx + 1} Age
                      </span>
                      <span className="text-slate-400 text-[10px] font-semibold bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                        {child.age <= 4 ? 'Free Infant' : 'Child rate applies'}
                      </span>
                    </div>

                    <AgePillRow
                      selected={child.age}
                      onChange={(age) => updateChildAge(idx, age)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end px-5 py-3 border-t border-slate-100 bg-slate-50">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm"
            >
              Apply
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
    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden w-fit bg-white">
      <button
        type="button"
        onClick={onDecrement}
        disabled={disableDec}
        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-r border-slate-200"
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
        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-l border-slate-200"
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
          className={`shrink-0 w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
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
