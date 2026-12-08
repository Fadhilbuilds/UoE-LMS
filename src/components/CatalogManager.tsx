import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, X } from 'lucide-react';
import {
  CollectionType,
  FloorLevel,
  LibraryResource,
  ResourceStatus,
  SchoolName,
} from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { COLLECTION_SHORT_LABELS } from '../utils/borrowingRules';

interface CatalogManagerProps {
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

const STATUSES: ResourceStatus[] = [
  'Available',
  'Checked Out',
  'Reserved',
  'At Bindery',
  'Lost',
];

export const CatalogManager: React.FC<CatalogManagerProps> = ({ onNotify }) => {
  const { resources, addResource, updateResource } = useLibrary();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ResourceStatus | 'all'>(
    'all'
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingResource, setEditingResource] =
    useState<LibraryResource | null>(null);

  // Add form state
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newIsbn, setNewIsbn] = useState('');
  const [newCallNo, setNewCallNo] = useState('');
  const [newAccession, setNewAccession] = useState(
    `CHEP-2026-${String(Math.floor(1000 + Math.random() * 8999))}`
  );
  const [newPublisher, setNewPublisher] = useState(
    'University of Eldoret Press'
  );
  const [newYear, setNewYear] = useState(2025);
  const [newSchool, setNewSchool] = useState<SchoolName>('Agriculture');
  const [newCollection, setNewCollection] =
    useState<CollectionType>('open_shelf');
  const [newFloor, setNewFloor] = useState<FloorLevel>('2nd Floor');
  const [newBay, setNewBay] = useState('Bay A-02');
  const [newCopies, setNewCopies] = useState(3);
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newAbstract, setNewAbstract] = useState('');

  // Edit form state
  const [editCopies, setEditCopies] = useState(1);
  const [editAvail, setEditAvail] = useState(1);
  const [editStatus, setEditStatus] = useState<ResourceStatus>('Available');
  const [editFloor, setEditFloor] = useState<FloorLevel>('2nd Floor');
  const [editBay, setEditBay] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.accessionNumber.toLowerCase().includes(q) ||
        r.callNumber.toLowerCase().includes(q) ||
        (r.courseCode && r.courseCode.toLowerCase().includes(q))
      );
    });
  }, [resources, query, statusFilter]);

  const openEditModal = (res: LibraryResource) => {
    setEditingResource(res);
    setEditCopies(res.totalCopies);
    setEditAvail(res.availableCopies);
    setEditStatus(res.status);
    setEditFloor(res.floorLocation);
    setEditBay(res.shelfBay);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAuthor.trim() || !newCallNo.trim()) {
      onNotify(false, 'Title, Author, and Call Number are required.');
      return;
    }

    const res = addResource({
      accessionNumber: newAccession.trim(),
      barcode: `990101${Math.floor(1000 + Math.random() * 8999)}`,
      callNumber:
        newCollection === 'reference' &&
        !newCallNo.trim().toLowerCase().startsWith('ref.')
          ? `Ref. ${newCallNo.trim()}`
          : newCallNo.trim(),
      isbn: newIsbn.trim() || '978-9966-000-00-0',
      title: newTitle.trim(),
      author: newAuthor.trim(),
      publisher: newPublisher.trim() || 'University of Eldoret Press',
      year: Number(newYear) || 2025,
      school: newSchool,
      collectionType: newCollection,
      floorLocation: newFloor,
      shelfBay: newBay.trim() || 'General Stack',
      totalCopies: Math.max(1, Number(newCopies) || 1),
      courseCode:
        newCollection === 'past_paper' ? newCourseCode.trim() : undefined,
      abstract:
        newAbstract.trim() ||
        `Cataloged academic holding for Chepkoilel University (${newSchool}).`,
    });

    onNotify(res.ok, res.message);
    if (res.ok) {
      setShowAddModal(false);
      setNewTitle('');
      setNewAuthor('');
      setNewIsbn('');
      setNewCallNo('');
      setNewCourseCode('');
      setNewAbstract('');
      setNewAccession(
        `CHEP-2026-${String(Math.floor(1000 + Math.random() * 8999))}`
      );
    }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResource) return;
    const res = updateResource(editingResource.id, {
      totalCopies: Math.max(1, Number(editCopies) || 1),
      availableCopies: Math.min(
        Math.max(1, Number(editCopies) || 1),
        Math.max(0, Number(editAvail) || 0)
      ),
      status: editStatus,
      floorLocation: editFloor,
      shelfBay: editBay.trim() || editingResource.shelfBay,
    });
    onNotify(res.ok, res.message);
    if (res.ok) {
      setEditingResource(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">
            Catalog & Physical Inventory Management
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Add new academic acquisitions, adjust copy counts, or mark volumes
            At Bindery / Lost
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add New Resource
        </button>
      </section>

      {/* Inventory Table */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5EAE6] flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search accession, call no., title..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg focus:bg-white focus:border-[#16653E] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F1] rounded-lg">
            {(['all', ...STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-[#0D3B26] text-white'
                    : 'text-neutral-700 hover:text-neutral-900'
                }`}
              >
                {st === 'all' ? 'All Statuses' : st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5EAE6] bg-[#F8F9F7] text-xs font-semibold text-neutral-600">
                <th className="py-3 px-5">Accession & Call No.</th>
                <th className="py-3 px-4">Title & Author</th>
                <th className="py-3 px-4">Collection & Floor</th>
                <th className="py-3 px-4 text-right">Copies</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EE] text-sm">
              {filtered.map((res) => (
                <tr key={res.id} className="hover:bg-[#FAFBF9]">
                  <td className="py-3 px-5 whitespace-nowrap">
                    <p className="font-mono text-xs font-semibold text-neutral-900 tabular-nums">
                      {res.accessionNumber}
                    </p>
                    <p className="font-mono text-xs text-neutral-500 mt-0.5 tabular-nums">
                      {res.callNumber}
                    </p>
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <p className="font-medium text-neutral-900 truncate">
                      {res.title}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {res.author}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <p className="font-medium text-neutral-800">
                      {COLLECTION_SHORT_LABELS[res.collectionType]}
                    </p>
                    <p className="text-neutral-500 mt-0.5">
                      {res.floorLocation} · {res.shelfBay}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-neutral-800 tabular-nums whitespace-nowrap">
                    {res.availableCopies} / {res.totalCopies}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        res.status === 'Available'
                          ? 'text-[#15803D]'
                          : res.status === 'Reserved' ||
                            res.status === 'At Bindery'
                          ? 'text-[#B45309]'
                          : 'text-[#B91C1C]'
                      }
                    >
                      {res.status}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditModal(res)}
                      className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Resource Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE2DD] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5EAE6] flex items-center justify-between">
              <h3 className="text-base font-semibold text-neutral-900">
                Catalog New Library Resource
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Precision Agriculture & Soil Sensors in Kenya"
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg focus:border-[#16653E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Author(s) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="e.g. Ruto, K. & Mwangi, E."
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg focus:border-[#16653E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Call Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCallNo}
                    onChange={(e) => setNewCallNo(e.target.value)}
                    placeholder="e.g. S 494.5 .R87"
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg focus:border-[#16653E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Accession Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAccession}
                    onChange={(e) => setNewAccession(e.target.value)}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg focus:border-[#16653E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    ISBN
                  </label>
                  <input
                    type="text"
                    value={newIsbn}
                    onChange={(e) => setNewIsbn(e.target.value)}
                    placeholder="978-9966-..."
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg focus:border-[#16653E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    School / Subject
                  </label>
                  <select
                    value={newSchool}
                    onChange={(e) => setNewSchool(e.target.value as SchoolName)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                  >
                    {SCHOOLS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Collection Type
                  </label>
                  <select
                    value={newCollection}
                    onChange={(e) =>
                      setNewCollection(e.target.value as CollectionType)
                    }
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                  >
                    <option value="open_shelf">Open-Shelf Collection</option>
                    <option value="short_loan">Short Loan (24h)</option>
                    <option value="reference">Reference (Ref.)</option>
                    <option value="past_paper">Past Exam Paper</option>
                    <option value="repository">Repository / E-Resource</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Floor Level
                  </label>
                  <select
                    value={newFloor}
                    onChange={(e) => setNewFloor(e.target.value as FloorLevel)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                  >
                    {FLOORS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Shelf Bay & Total Copies
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newBay}
                      onChange={(e) => setNewBay(e.target.value)}
                      placeholder="Bay A-02"
                      className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                    />
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={newCopies}
                      onChange={(e) => setNewCopies(Number(e.target.value))}
                      className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                    />
                  </div>
                </div>
                {newCollection === 'past_paper' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Course Code (for Past Paper Archive)
                    </label>
                    <input
                      type="text"
                      value={newCourseCode}
                      onChange={(e) => setNewCourseCode(e.target.value)}
                      placeholder="e.g. COM 310"
                      className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Publisher
                  </label>
                  <input
                    type="text"
                    value={newPublisher}
                    onChange={(e) => setNewPublisher(e.target.value)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    value={newYear}
                    onChange={(e) => setNewYear(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Abstract / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={newAbstract}
                    onChange={(e) => setNewAbstract(e.target.value)}
                    placeholder="Brief description of subject scope..."
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E5EAE6]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg"
                >
                  Save to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Inventory Modal */}
      {editingResource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE2DD] rounded-xl max-w-md w-full shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5EAE6] flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#16653E]">
                  {editingResource.accessionNumber}
                </p>
                <h3 className="text-base font-semibold text-neutral-900 truncate">
                  {editingResource.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingResource(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Total Copies
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={editCopies}
                    onChange={(e) => setEditCopies(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Available Copies
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={editCopies}
                    value={editAvail}
                    onChange={(e) => setEditAvail(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Inventory Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as ResourceStatus)
                  }
                  className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Setting status to At Bindery or Lost sets available copies to
                  0 and blocks checkout.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Floor Location
                  </label>
                  <select
                    value={editFloor}
                    onChange={(e) => setEditFloor(e.target.value as FloorLevel)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                  >
                    {FLOORS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Shelf Bay
                  </label>
                  <input
                    type="text"
                    value={editBay}
                    onChange={(e) => setEditBay(e.target.value)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E5EAE6]">
                <button
                  type="button"
                  onClick={() => setEditingResource(null)}
                  className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg"
                >
                  Update Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
