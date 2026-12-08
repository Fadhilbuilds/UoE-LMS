import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Filter,
  Lock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  CollectionType,
  FloorLevel,
  LibraryResource,
  SchoolName,
} from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import {
  COLLECTION_LABELS,
  COLLECTION_SHORT_LABELS,
} from '../utils/borrowingRules';
import { ResourceDetailModal } from './ResourceDetailModal';

interface OpacCatalogProps {
  initialFloorFilter?: FloorLevel | 'all';
  onNotify: (ok: boolean, message: string) => void;
}

const SCHOOLS: SchoolName[] = [
  'Agriculture',
  'Environmental Studies',
  'Science',
  'Education',
  'Engineering',
  'Economics & Business',
  'Natural Resources',
];

const FLOORS: FloorLevel[] = [
  'Ground Floor',
  '1st Floor',
  '2nd Floor',
  '3rd Floor',
  'Digital / MyLOFT',
];

const COLLECTION_TABS: { id: CollectionType | 'all'; label: string }[] = [
  { id: 'all', label: 'All Collections' },
  { id: 'open_shelf', label: 'Open-Shelf' },
  { id: 'short_loan', label: 'Short Loan (24h)' },
  { id: 'reference', label: 'Reference (Ref.)' },
  { id: 'past_paper', label: 'Past Exam Papers' },
  { id: 'repository', label: 'Repository & MyLOFT' },
];

export const OpacCatalog: React.FC<OpacCatalogProps> = ({
  initialFloorFilter = 'all',
  onNotify,
}) => {
  const { resources, activePatron } = useLibrary();

  const [query, setQuery] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<
    CollectionType | 'all'
  >('all');
  const [schoolFilter, setSchoolFilter] = useState<SchoolName | 'all'>('all');
  const [floorFilter, setFloorFilter] = useState<FloorLevel | 'all'>(
    initialFloorFilter
  );
  const [availabilityOnly, setAvailabilityOnly] = useState(false);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(
    null
  );

  // Keep floor filter synced when navigated from Floor Directory
  React.useEffect(() => {
    setFloorFilter(initialFloorFilter);
  }, [initialFloorFilter]);

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((item) => {
      if (collectionFilter !== 'all' && item.collectionType !== collectionFilter)
        return false;
      if (schoolFilter !== 'all' && item.school !== schoolFilter) return false;
      if (floorFilter !== 'all' && item.floorLocation !== floorFilter)
        return false;
      if (
        availabilityOnly &&
        (item.availableCopies <= 0 ||
          item.status === 'At Bindery' ||
          item.status === 'Lost')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.isbn.toLowerCase().includes(q) ||
        item.callNumber.toLowerCase().includes(q) ||
        item.accessionNumber.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.school.toLowerCase().includes(q) ||
        (item.courseCode && item.courseCode.toLowerCase().includes(q))
      );
    });
  }, [
    resources,
    query,
    collectionFilter,
    schoolFilter,
    floorFilter,
    availabilityOnly,
  ]);

  const selectedResource = useMemo(
    () => resources.find((r) => r.id === selectedResourceId) || null,
    [resources, selectedResourceId]
  );

  const clearAllFilters = () => {
    setQuery('');
    setCollectionFilter('all');
    setSchoolFilter('all');
    setFloorFilter('all');
    setAvailabilityOnly(false);
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    collectionFilter !== 'all' ||
    schoolFilter !== 'all' ||
    floorFilter !== 'all' ||
    availabilityOnly;

  return (
    <div className="space-y-6">
      {/* Campus Architectural Header */}
      <section className="relative overflow-hidden rounded-xl border border-[#DCE2DD] bg-[#08291A]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between text-white">
            <div>
              <p className="text-xs font-medium text-[#FCD34D]">
                Chepkoilel University · University of Eldoret — Eldoret, Kenya
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-2 leading-tight text-white">
                Online Public Access Catalog
              </h1>
              <p className="mt-2.5 text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
                Search over 12,000 students’ and faculty print volumes, 24-hour
                Short Loan course texts, Reference works, Course Code Past
                Examination Papers, and MyLOFT digital research repositories across
                our 4-level campus library.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-emerald-100/80">
              <span>
                Quick Course Codes:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCollectionFilter('past_paper');
                    setQuery('COM 215');
                  }}
                  className="font-mono text-[#FCD34D] hover:underline ml-1"
                >
                  COM 215
                </button>
                <span className="mx-1.5 text-emerald-100/40">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setCollectionFilter('past_paper');
                    setQuery('AGR 101');
                  }}
                  className="font-mono text-[#FCD34D] hover:underline"
                >
                  AGR 101
                </button>
                <span className="mx-1.5 text-emerald-100/40">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setCollectionFilter('past_paper');
                    setQuery('ENV 310');
                  }}
                  className="font-mono text-[#FCD34D] hover:underline"
                >
                  ENV 310
                </button>
              </span>
              <span className="text-emerald-100/40 hidden sm:inline">|</span>
              <span>
                Patron: <strong className="text-white">{activePatron.name}</strong>{' '}
                <span className="font-mono text-emerald-100/80">
                  ({activePatron.regNumber})
                </span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[190px] lg:min-h-full bg-[#0D3B26]">
            <img
              src="/src/assets/images/chepkoilel_library_exterior_1796721697454.jpg"
              alt="Chepkoilel University Library campus building in Eldoret, Kenya"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08291A] via-[#08291A]/35 to-transparent lg:block hidden" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08291A]/80 via-transparent to-transparent lg:hidden" />
          </div>
        </div>
      </section>

      {/* Search & Multi-Facet Filter Bar */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Title, Author, ISBN, Call No., Accession #, or Course Code (e.g. COM 215)..."
              aria-label="Search library catalog"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg text-neutral-900 placeholder:text-neutral-500 focus:bg-white focus:border-[#16653E] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="lg:col-span-2">
            <select
              value={schoolFilter}
              onChange={(e) =>
                setSchoolFilter(e.target.value as SchoolName | 'all')
              }
              aria-label="Filter by School or Subject"
              className="w-full py-2.5 px-3 text-sm bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg text-neutral-800 focus:bg-white focus:border-[#16653E] focus:outline-none"
            >
              <option value="all">All Schools / Subjects</option>
              {SCHOOLS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={floorFilter}
              onChange={(e) =>
                setFloorFilter(e.target.value as FloorLevel | 'all')
              }
              aria-label="Filter by Library Floor"
              className="w-full py-2.5 px-3 text-sm bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg text-neutral-800 focus:bg-white focus:border-[#16653E] focus:outline-none"
            >
              <option value="all">All 4 Floors & Digital</option>
              {FLOORS.map((fl) => (
                <option key={fl} value={fl}>
                  {fl}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center">
            <label className="w-full py-2.5 px-3 text-sm bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg text-neutral-800 flex items-center gap-2 select-none hover:bg-neutral-50">
              <input
                type="checkbox"
                checked={availabilityOnly}
                onChange={(e) => setAvailabilityOnly(e.target.checked)}
                className="rounded border-neutral-300 text-[#0D3B26] focus:ring-[#16653E]"
              />
              <span className="truncate">Available now</span>
            </label>
          </div>
        </div>

        {/* Collection Type Segmented Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F1] rounded-lg"
            role="tablist"
            aria-label="Collection type filter"
          >
            {COLLECTION_TABS.map((tab) => {
              const active = collectionFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCollectionFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0D3B26] text-white shadow-xs'
                      : 'text-neutral-700 hover:text-neutral-900 hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-neutral-600 tabular-nums">
            <span>
              Showing <strong className="text-neutral-900">{filteredResources.length}</strong> of{' '}
              {resources.length} catalog records
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[#16653E] font-medium hover:underline whitespace-nowrap shrink-0"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Catalog Results Grid / Empty State */}
      {filteredResources.length === 0 ? (
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-12 text-center">
          <Filter className="w-8 h-8 text-neutral-400 mx-auto" />
          <h3 className="mt-3 text-base font-semibold text-neutral-900">
            No matching library records found
          </h3>
          <p className="mt-1 text-sm text-neutral-600 max-w-md mx-auto">
            Try searching by a broader keyword, clearing your floor or school
            filter, or searching a course code like COM 215 or AGR 101.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors"
          >
            Reset Catalog Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredResources.map((item) => {
            const isRef = item.collectionType === 'reference';
            const isDigital =
              item.collectionType === 'past_paper' ||
              item.collectionType === 'repository';

            let statusColor = 'text-[#15803D]';
            let statusText = `Available · ${item.availableCopies}/${item.totalCopies} copies`;

            if (isRef) {
              statusColor = 'text-[#B45309]';
              statusText = 'In-Library Use Only (Ref.)';
            } else if (item.collectionType === 'past_paper') {
              statusColor = 'text-[#16653E]';
              statusText = `Digital & 2nd Floor Archive`;
            } else if (item.collectionType === 'repository') {
              statusColor = 'text-[#16653E]';
              statusText = 'Open Digital / MyLOFT Access';
            } else if (item.status === 'At Bindery') {
              statusColor = 'text-[#B45309]';
              statusText = 'At 3rd Floor Bindery';
            } else if (item.status === 'Lost') {
              statusColor = 'text-[#B91C1C]';
              statusText = 'Marked Lost';
            } else if (item.availableCopies <= 0 || item.status === 'Checked Out') {
              statusColor = 'text-[#B91C1C]';
              statusText = `Checked Out · 0/${item.totalCopies} available`;
            } else if (item.status === 'Reserved') {
              statusColor = 'text-[#B45309]';
              statusText = `Reserved Hold · ${item.availableCopies}/${item.totalCopies} copy`;
            }

            return (
              <article
                key={item.id}
                className="bg-white border border-[#DCE2DD] hover:border-[#9EB5A7] rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  {/* Quiet 1-line unboxed metadata kicker */}
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                    <span className="truncate font-medium text-[#16653E]">
                      {COLLECTION_SHORT_LABELS[item.collectionType]} ·{' '}
                      {item.school}
                    </span>
                    <span className="font-mono text-neutral-500 shrink-0 tabular-nums">
                      {item.courseCode || item.year}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="mt-2 text-base font-semibold text-neutral-900 leading-snug line-clamp-2">
                    <button
                      type="button"
                      onClick={() => setSelectedResourceId(item.id)}
                      className="text-left hover:text-[#0D3B26] transition-colors"
                    >
                      {item.title}
                    </button>
                  </h3>

                  {/* Author */}
                  <p className="mt-1 text-xs text-neutral-600 truncate">
                    {item.author}
                  </p>

                  {/* Call Number & Floor Location */}
                  <div className="mt-3 pt-3 border-t border-[#EFF2EE] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-neutral-500">Call No.</span>
                      <span className="font-mono font-medium text-neutral-900 tabular-nums truncate">
                        {item.callNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-neutral-500">Location</span>
                      <span className="text-neutral-800 inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#16653E] shrink-0" />
                        {item.floorLocation} · {item.shelfBay}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-neutral-500">Accession</span>
                      <span className="font-mono text-neutral-600 tabular-nums">
                        {item.accessionNumber}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Status & Action */}
                <div className="mt-4 pt-3 border-t border-[#EFF2EE] flex items-center justify-between gap-3">
                  <span
                    className={`text-xs font-semibold inline-flex items-center gap-1.5 ${statusColor}`}
                  >
                    {isRef && <Lock className="w-3.5 h-3.5 shrink-0" />}
                    {statusText}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedResourceId(item.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0D3B26] bg-[#E6F2EC] hover:bg-[#D2E8DC] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {isDigital ? (
                      <>
                        <ExternalLink className="w-3.5 h-3.5" />
                        Access
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-3.5 h-3.5" />
                        Inspect
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail & Circulation Modal */}
      <ResourceDetailModal
        resource={selectedResource}
        onClose={() => setSelectedResourceId(null)}
        onNotify={onNotify}
      />
    </div>
  );
};
