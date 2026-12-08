import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Clock,
  Layers,
  Monitor,
  Users,
} from 'lucide-react';
import { FLOOR_DIRECTORY } from '../data/seedData';
import { FloorLevel } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { COLLECTION_SHORT_LABELS } from '../utils/borrowingRules';

interface FloorDirectoryProps {
  onBrowseFloor: (floor: FloorLevel) => void;
}

export const FloorDirectory: React.FC<FloorDirectoryProps> = ({
  onBrowseFloor,
}) => {
  const { resources } = useLibrary();
  const [selectedFloor, setSelectedFloor] =
    useState<Exclude<FloorLevel, 'Digital / MyLOFT'>>('Ground Floor');

  const countsByFloor = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of resources) {
      counts[r.floorLocation] = (counts[r.floorLocation] || 0) + 1;
    }
    return counts;
  }, [resources]);

  const activeFloorData =
    FLOOR_DIRECTORY.find((f) => f.floor === selectedFloor) ||
    FLOOR_DIRECTORY[0];

  return (
    <div className="space-y-6">
      {/* Architectural Reading Hall Showcase */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#16653E]">
              4-Level Campus Facility · Chepkoilel Main Library
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900 mt-2 leading-tight">
              Library Floor Guide & Specialized Zones
            </h1>
            <p className="mt-2.5 text-sm text-neutral-600 leading-relaxed max-w-2xl">
              Navigate 1,350 reading seats across four dedicated levels—from the
              inclusive Ground Floor PWD Reading Area and 1st Floor ICT &
              Systems Lab to the 2nd Floor Past Papers Archive and 3rd Floor
              Postgraduate Thesis Bindery.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#EFF2EE] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#16653E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-neutral-900">Opening Hours</p>
                <p className="text-neutral-600 mt-0.5 tabular-nums">
                  Mon–Fri: 08:00 – 22:00
                </p>
                <p className="text-neutral-600 tabular-nums">
                  Sat: 09:00 – 17:00 · Sun: 14:00 – 18:00
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Accessibility className="w-4 h-4 text-[#16653E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-neutral-900">
                  PWD Inclusive Access
                </p>
                <p className="text-neutral-600 mt-0.5">
                  Ground Floor step-free reading bay & JAWS/NVDA workstations
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Monitor className="w-4 h-4 text-[#16653E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-neutral-900">
                  ICT & MyLOFT Support
                </p>
                <p className="text-neutral-600 mt-0.5">
                  1st Floor Systems Lab (60 terminals + eduroam helpdesk)
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#0D3B26]">
          <img
            src="/src/assets/images/library_reading_hall_1796721697452.jpg"
            alt="Chepkoilel University Library sunlit reading hall with oak tables and green lamps"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
        </div>
      </section>

      {/* Interactive 4-Floor Selector & Detail Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Floor Stack Navigation */}
        <div className="lg:col-span-4 space-y-2.5">
          {FLOOR_DIRECTORY.slice()
            .reverse()
            .map((floor) => {
              const isSelected = floor.floor === selectedFloor;
              const catalogCount = countsByFloor[floor.floor] || 0;
              return (
                <button
                  key={floor.floor}
                  type="button"
                  onClick={() => setSelectedFloor(floor.floor)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-[#0D3B26] border-[#0D3B26] text-white'
                      : 'bg-white border-[#DCE2DD] hover:border-[#9EB5A7] text-neutral-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-mono font-semibold ${
                        isSelected ? 'text-[#FCD34D]' : 'text-[#16653E]'
                      }`}
                    >
                      {floor.levelTag}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isSelected ? 'text-emerald-100' : 'text-neutral-500'
                      }`}
                    >
                      {floor.seatingCapacity} seats · {catalogCount} titles
                    </span>
                  </div>
                  <p className="mt-1 text-base font-semibold">{floor.floor}</p>
                  <p
                    className={`mt-1 text-xs leading-snug ${
                      isSelected ? 'text-emerald-100/90' : 'text-neutral-600'
                    }`}
                  >
                    {floor.headline}
                  </p>
                </button>
              );
            })}
        </div>

        {/* Selected Floor Detailed Blueprint */}
        <div className="lg:col-span-8 bg-white border border-[#DCE2DD] rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#E5EAE6] pb-5">
            <div>
              <p className="text-xs font-mono font-semibold text-[#16653E]">
                {activeFloorData.levelTag} · {activeFloorData.floor}
              </p>
              <h2 className="font-display text-xl font-semibold text-neutral-900 mt-1">
                {activeFloorData.headline}
              </h2>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                {activeFloorData.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onBrowseFloor(activeFloorData.floor)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Browse Floor Catalog
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Key Floor Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-[#F8F9F7] rounded-lg border border-[#E5EAE6]">
              <span className="text-neutral-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#16653E]" />
                Reading Capacity
              </span>
              <p className="mt-1 text-base font-semibold text-neutral-900 font-mono tabular-nums">
                {activeFloorData.seatingCapacity} study seats
              </p>
            </div>
            <div className="p-3.5 bg-[#F8F9F7] rounded-lg border border-[#E5EAE6]">
              <span className="text-neutral-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#16653E]" />
                Cataloged Holdings
              </span>
              <p className="mt-1 text-base font-semibold text-neutral-900 font-mono tabular-nums">
                {countsByFloor[activeFloorData.floor] || 0} indexed items
              </p>
            </div>
            <div className="p-3.5 bg-[#F8F9F7] rounded-lg border border-[#E5EAE6]">
              <span className="text-neutral-500">Collections Hosted</span>
              <p className="mt-1 text-xs font-medium text-neutral-900 leading-snug">
                {activeFloorData.collectionsHosted
                  .map((c) => COLLECTION_SHORT_LABELS[c])
                  .join(' · ')}
              </p>
            </div>
          </div>

          {/* Floor Zones List */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-neutral-900">
              Dedicated Reading Zones & Service Desks
            </h3>
            <div className="divide-y divide-[#EFF2EE] border border-[#E5EAE6] rounded-xl overflow-hidden">
              {activeFloorData.zones.map((zone) => (
                <div
                  key={zone.name}
                  className={`p-4 ${
                    zone.highlight ? 'bg-[#F2F8F5]' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-neutral-900">
                      {zone.name}
                    </p>
                    {zone.highlight && (
                      <span className="text-xs font-medium text-[#16653E]">
                        Key Campus Facility
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-neutral-700 leading-relaxed">
                    {zone.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Accessibility Note */}
          <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex items-start gap-2.5 text-xs text-[#92400E]">
            <Accessibility className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">
                Accessibility & Mobility Provision:
              </strong>{' '}
              {activeFloorData.accessibilityNote}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
