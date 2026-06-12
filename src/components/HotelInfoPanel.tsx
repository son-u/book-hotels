import { useState } from 'react';
import { FiMapPin, FiStar, FiChevronLeft, FiChevronRight, FiWifi, FiDroplet, FiActivity, FiCoffee } from 'react-icons/fi';
import { MdOutlineSpa } from 'react-icons/md';
import { BsCheckCircle } from 'react-icons/bs';
import type { Hotel } from '../types';

function amenityIcon(name: string) {
  const l = name.toLowerCase();
  if (l.includes('wi-fi') || l.includes('wifi')) return <FiWifi className="w-4 h-4" />;
  if (l.includes('pool') || l.includes('swim'))  return <FiDroplet className="w-4 h-4" />;
  if (l.includes('gym') || l.includes('fitness')) return <FiActivity className="w-4 h-4" />;
  if (l.includes('dining') || l.includes('restaurant') || l.includes('breakfast')) return <FiCoffee className="w-4 h-4" />;
  if (l.includes('spa'))  return <MdOutlineSpa className="w-4 h-4" />;
  return <BsCheckCircle className="w-4 h-4" />;
}

interface HotelInfoPanelProps {
  hotel: Hotel;
}

export default function HotelInfoPanel({ hotel }: HotelInfoPanelProps) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const images = hotel.images.filter(Boolean);
  const prev = () => setGalleryIndex((i) => (i - 1 + images.length) % images.length);
  const next = () => setGalleryIndex((i) => (i + 1) % images.length);

  return (
    <div className="flex flex-col gap-6">

      {/* ── Hotel Header ───────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          {/* Stars */}
          <div className="flex items-center gap-1 mb-2">
            {Array.from({ length: hotel.stars }).map((_, i) => (
              <FiStar key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
            ))}
            <span className="text-amber-500 text-xs font-semibold ml-1">{hotel.stars}-Star Property</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 leading-tight">{hotel.name}</h1>
          <p className="flex items-center gap-1.5 text-slate-500 text-sm mt-1.5">
            <FiMapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            {hotel.location}
          </p>
        </div>

        {/* Rating badge */}
        <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm shrink-0">
          <div>
            <p className="text-2xl font-bold text-slate-900 leading-none">{hotel.rating}</p>
            <p className="text-xs text-slate-400 mt-0.5">{hotel.reviews} reviews</p>
          </div>
          <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
            <FiStar className="w-5 h-5 fill-blue-600 text-blue-600" />
          </div>
        </div>
      </div>

      {/* ── Gallery ────────────────────────────────────────────────── */}
      {images.length > 0 && (
        <div className="flex flex-col gap-2">
          {/* Main image */}
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden group bg-slate-100">
            <img
              src={images[galleryIndex]}
              alt={`${hotel.name} photo ${galleryIndex + 1}`}
              className="w-full h-full object-cover transition-opacity duration-300"
            />
            {images.length > 1 && (
              <>
                <button
                  onClick={prev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                >
                  <FiChevronLeft className="w-5 h-5 text-slate-700" />
                </button>
                <button
                  onClick={next}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                >
                  <FiChevronRight className="w-5 h-5 text-slate-700" />
                </button>
                <span className="absolute bottom-3 right-3 bg-black/50 text-white text-xs px-2.5 py-1 rounded-full">
                  {galleryIndex + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto hide-scrollbar">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setGalleryIndex(idx)}
                  className={`shrink-0 w-20 h-14 rounded-lg overflow-hidden transition-all ${
                    galleryIndex === idx
                      ? 'ring-2 ring-blue-500 opacity-100'
                      : 'opacity-60 hover:opacity-90'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Description ────────────────────────────────────────────── */}
      <div>
        <h2 className="text-base font-semibold text-slate-800 mb-2">About this property</h2>
        <p className="text-slate-500 text-sm leading-relaxed">{hotel.description}</p>
      </div>

      {/* ── Check-in / Check-out times ─────────────────────────────── */}
      {(hotel.checkInTime || hotel.checkOutTime) && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Check-in</p>
            <p className="text-slate-800 font-bold text-lg mt-1">{hotel.checkInTime}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Check-out</p>
            <p className="text-slate-800 font-bold text-lg mt-1">{hotel.checkOutTime}</p>
          </div>
        </div>
      )}

      {/* ── Amenities ──────────────────────────────────────────────── */}
      {hotel.amenities.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-slate-800 mb-3">Amenities</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {hotel.amenities.map((a) => (
              <div key={a} className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-2.5">
                <span className="text-blue-500 shrink-0">{amenityIcon(a)}</span>
                <span className="text-slate-600 text-sm">{a}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
