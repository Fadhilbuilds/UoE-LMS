import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookmarkPlus,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lock,
  MapPin,
  X,
} from 'lucide-react';
import { LibraryResource } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import {
  COLLECTION_LABELS,
  validateCheckoutEligibility,
} from '../utils/borrowingRules';

interface ResourceDetailModalProps {
  resource: LibraryResource | null;
  onClose: () => void;
  onNotify: (ok: boolean, message: string) => void;
}

export const ResourceDetailModal: React.FC<ResourceDetailModalProps> = ({
  resource,
  onClose,
  onNotify,
}) => {
  const {
    role,
    activePatron,
    loans,
    resources,
    holds,
    checkoutResource,
    placeHold,
  } = useLibrary();

  const [digitalPreviewOpen, setDigitalPreviewOpen] = useState(false);

  if (!resource) return null;

  const eligibility = validateCheckoutEligibility(
    activePatron,
    resource,
    loans,
    resources,
    holds
  );

  const activeHoldCount = holds.filter(
    (h) =>
      h.resourceId === resource.id &&
      (h.status === 'waiting' || h.status === 'ready')
  ).length;

  const patronHasHold = holds.some(
    (h) =>
      h.resourceId === resource.id &&
      h.patronId === activePatron.id &&
      (h.status === 'waiting' || h.status === 'ready')
  );

  const isDigitalOnly =
    resource.collectionType === 'past_paper' ||
    resource.collectionType === 'repository';
  const isReference = resource.collectionType === 'reference';

  const handleBorrow = () => {
    const res = checkoutResource(
      activePatron.id,
      resource.id,
      role === 'librarian' ? 'Librarian Quick Issue' : 'OPAC Self-Service'
    );
    onNotify(res.ok, res.message);
    if (res.ok) {
      onClose();
    }
  };

  const handleHold = () => {
    const res = placeHold(activePatron.id, resource.id);
    onNotify(res.ok, res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-modal-title"
    >
      <div className="bg-white border border-[#DCE2DD] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-[#E5EAE6] px-6 py-4 flex items-start justify-between gap-4 z-10">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#16653E]">
              {COLLECTION_LABELS[resource.collectionType]}
              <span className="mx-1.5 text-neutral-300">/</span>
              <span>{resource.school}</span>
            </p>
            <h2
              id="resource-modal-title"
              className="text-lg font-semibold text-neutral-900 mt-1 leading-snug"
            >
              {resource.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close catalog record"
            className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Author & Abstract */}
          <div>
            <p className="text-sm font-medium text-neutral-800">
              {resource.author}
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              {resource.publisher} · {resource.year}
              {resource.examPeriod ? ` · ${resource.examPeriod}` : ''}
            </p>
            <p className="mt-3 text-sm text-neutral-700 leading-relaxed">
              {resource.abstract}
            </p>
          </div>

          {/* Bibliographic & Shelf Grid */}
          <div className="border-t border-b border-[#E5EAE6] py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-neutral-500 block">
                Call Number
              </span>
              <span className="font-mono text-neutral-900 font-medium tabular-nums">
                {resource.callNumber}
              </span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block">
                Accession & Barcode
              </span>
              <span className="font-mono text-neutral-900 tabular-nums">
                {resource.accessionNumber} · {resource.barcode}
              </span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block">
                Physical Location
              </span>
              <span className="text-neutral-900 font-medium inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#16653E]" />
                {resource.floorLocation} · {resource.shelfBay}
              </span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block">
                ISBN / Identifier
              </span>
              <span className="font-mono text-neutral-900 tabular-nums">
                {resource.isbn}
              </span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block">
                Circulation Status
              </span>
              <span
                className={`font-medium ${
                  resource.status === 'Available'
                    ? 'text-[#15803D]'
                    : resource.status === 'Reserved'
                    ? 'text-[#B45309]'
                    : 'text-[#B91C1C]'
                }`}
              >
                {isReference
                  ? 'In-Library Use Only (Ref.)'
                  : `${resource.status} · ${resource.availableCopies} of ${resource.totalCopies} copies available`}
              </span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block">
                Active Reservation Queue
              </span>
              <span className="text-neutral-900 tabular-nums">
                {activeHoldCount} waiting{' '}
                {activeHoldCount === 1 ? 'patron' : 'patrons'}
              </span>
            </div>
          </div>

          {/* Digital / Past Paper Interactive Viewer */}
          {isDigitalOnly && (
            <div className="bg-[#F2F8F5] border border-[#CFE3D7] rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0D3B26]">
                    {resource.collectionType === 'past_paper'
                      ? `Course Code Archive: ${resource.courseCode || 'Exam Compendium'}`
                      : 'Chepkoilel Institutional Repository & MyLOFT Access'}
                  </p>
                  <p className="text-xs text-neutral-700 mt-1">
                    {resource.collectionType === 'past_paper'
                      ? 'Authorized for Chepkoilel University students and faculty. Bound physical copies are also shelved on the 2nd Floor.'
                      : 'Open-access academic repository and MyLOFT authenticated off-campus database gateway.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDigitalPreviewOpen((v) => !v)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {digitalPreviewOpen ? 'Hide Preview' : 'Open Digital Copy'}
                </button>
              </div>

              {digitalPreviewOpen && (
                <div className="bg-white border border-[#DCE2DD] rounded-lg p-4 text-xs text-neutral-700 space-y-2">
                  <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                    <span className="font-mono font-semibold text-neutral-900">
                      {resource.courseCode
                        ? `UNIVERSITY OF ELDORET · ${resource.courseCode} EXAM ARCHIVE`
                        : 'CHEPKOILEL UNIVERSITY DIGITAL REPOSITORY'}
                    </span>
                    <span className="text-[#16653E] font-medium inline-flex items-center gap-1">
                      Authenticated Session <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                  {resource.collectionType === 'past_paper' ? (
                    <div className="space-y-1.5 leading-relaxed">
                      <p className="font-medium text-neutral-900">
                        Sitting: {resource.examPeriod || '2024/2025 Academic Year'} · Time Allowed: 2 Hours
                      </p>
                      <p>
                        Instructions: Answer Question ONE (Compulsory, 30 Marks) and any other TWO questions (20 Marks each). Non-programmable scientific calculators are permitted.
                      </p>
                      <p className="text-neutral-500">
                        Full printable PDF booklet available at the 1st Floor ICT & Systems Section and 2nd Floor Exam Archive Counter ({resource.shelfBay}).
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 leading-relaxed">
                      <p className="font-medium text-neutral-900">
                        Handle / Gateway: {resource.repositoryUrl}
                      </p>
                      <p>
                        Connected via MyLOFT Institutional Proxy for Chepkoilel Campus students & staff. Full-text PDF and APA 7th citation metadata ready.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Patron Borrowing Rules Feedback */}
          {!isDigitalOnly && (
            <div className="space-y-3">
              <div className="text-xs text-neutral-600 flex items-center justify-between">
                <span>
                  Active Patron:{' '}
                  <strong className="text-neutral-900">
                    {activePatron.name} ({activePatron.regNumber})
                  </strong>
                </span>
                <span className="font-mono text-neutral-500">
                  {eligibility.ruleSummary}
                </span>
              </div>

              {isReference ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 flex items-start gap-2.5 text-sm text-amber-900">
                  <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                  <span>
                    Reference Collection items marked <strong>Ref.</strong> are
                    restricted to in-library use on the{' '}
                    <strong>1st Floor</strong> and cannot be checked out.
                  </span>
                </div>
              ) : eligibility.allowed ? (
                <div className="bg-[#F2F8F5] border border-[#CFE3D7] rounded-lg p-3.5 flex items-start gap-2.5 text-sm text-[#0D3B26]">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>
                    Eligible for checkout. Due{' '}
                    <strong>
                      {new Date(eligibility.dueAtIso!).toLocaleString('en-KE', {
                        dateStyle: 'medium',
                        timeStyle:
                          resource.collectionType === 'short_loan'
                            ? 'short'
                            : undefined,
                      })}
                    </strong>
                    .
                  </span>
                </div>
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2.5 text-sm text-[#991B1B]">
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                  <span>{eligibility.reason}</span>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#E5EAE6]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Close
            </button>

            {!isDigitalOnly && !isReference && (
              <>
                <button
                  type="button"
                  onClick={handleHold}
                  disabled={patronHasHold || resource.status === 'Lost'}
                  className="px-4 py-2 text-sm font-medium text-[#0D3B26] bg-[#E6F2EC] hover:bg-[#D2E8DC] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  {patronHasHold ? 'Hold Active' : 'Place Hold'}
                </button>

                <button
                  type="button"
                  onClick={handleBorrow}
                  disabled={!eligibility.allowed}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0D3B26] hover:bg-[#134E33] disabled:bg-neutral-300 disabled:text-neutral-500 disabled:cursor-not-allowed rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4" />
                  {role === 'librarian' ? 'Issue to Patron' : 'Borrow Book'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
