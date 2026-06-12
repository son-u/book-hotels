import { FiCalendar, FiUsers } from 'react-icons/fi';
import OccupancyPicker from './OccupancyPicker';
import type { SearchState } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function addDays(date: string, n: number): string {
  const d = new Date(date || new Date().toISOString().split('T')[0]);
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

function calcNights(checkin: string, checkout: string): number | null {
  if (!checkin || !checkout) return null;
  const diff = (new Date(checkout).getTime() - new Date(checkin).getTime()) / 86_400_000;
  return diff > 0 ? Math.round(diff) : null;
}

// ─── FieldCell ────────────────────────────────────────────────────────────────
function FieldCell({
  label,
  icon,
  children,
  className = '',
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col justify-center px-5 py-3.5 ${className}`}>
      <span className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-widest font-semibold mb-1.5">
        {icon}
        {label}
      </span>
      {children}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface SearchBarProps {
  search: SearchState;
  onChange: (next: SearchState) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function SearchBar({ search, onChange }: SearchBarProps) {
  const today = new Date().toISOString().split('T')[0];
  const nights = calcNights(search.checkin, search.checkout);

  const handleCheckin = (v: string) => {
    const newCo = v >= search.checkout ? addDays(v, 1) : search.checkout;
    onChange({ ...search, checkin: v, checkout: newCo });
  };

  const handleCheckout = (v: string) => {
    onChange({ ...search, checkout: v });
  };

  return (
    <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-stretch divide-x divide-slate-200 min-h-[64px]">

          {/* Check-in */}
          <FieldCell
            label="Check-in"
            icon={<FiCalendar className="w-3 h-3" />}
            className="flex-1"
          >
            <input
              type="date"
              min={today}
              value={search.checkin}
              onChange={(e) => handleCheckin(e.target.value)}
              onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
              className="text-slate-800 text-sm font-semibold focus:outline-none cursor-pointer w-full bg-transparent"
            />
          </FieldCell>

          {/* Check-out */}
          <FieldCell
            label={nights ? `Check-out · ${nights} Night${nights > 1 ? 's' : ''}` : 'Check-out'}
            icon={<FiCalendar className="w-3 h-3" />}
            className="flex-1"
          >
            <input
              type="date"
              min={addDays(search.checkin, 1)}
              value={search.checkout}
              onChange={(e) => handleCheckout(e.target.value)}
              onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
              className="text-slate-800 text-sm font-semibold focus:outline-none cursor-pointer w-full bg-transparent"
            />
          </FieldCell>

          {/* Rooms & Guests */}
          <FieldCell
            label="Rooms & Guests"
            icon={<FiUsers className="w-3 h-3" />}
            className="flex-[1.5] overflow-visible"
          >
            <OccupancyPicker
              occupancy={search.occupancy}
              onChange={(occ) => onChange({ ...search, occupancy: occ })}
            />
          </FieldCell>

        </div>
      </div>
    </div>
  );
}
