import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { FloorLevel } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import {
  COLLECTION_SHORT_LABELS,
  formatKes,
  formatTimeRemaining,
  getLoanUnpaidFineKes,
  getPatronStanding,
  validateRenewalEligibility,
} from '../utils/borrowingRules';

interface PatronDashboardProps {
  onNavigateOpac: (floor?: FloorLevel | 'all') => void;
  onNavigateFloors: () => void;
  onNotify: (ok: boolean, message: string) => void;
}

export const PatronDashboard: React.FC<PatronDashboardProps> = ({
  onNavigateOpac,
  onNavigateFloors,
  onNotify,
}) => {
  const {
    patrons,
    activePatron,
    setActivePatronId,
    resources,
    loans,
    holds,
    renewLoan,
    cancelHold,
    settlePatronFines,
  } = useLibrary();

  const [loanTab, setLoanTab] = useState<'active' | 'history'>('active');

  const resourceMap = useMemo(
    () => new Map(resources.map((r) => [r.id, r])),
    [resources]
  );

  const now = new Date();
  const standing = getPatronStanding(activePatron, loans, resources, now);

  const patronActiveLoans = useMemo(
    () =>
      loans.filter(
        (l) => l.patronId === activePatron.id && l.status === 'active'
      ),
    [loans, activePatron.id]
  );

  const patronReturnedLoans = useMemo(
    () =>
      loans.filter(
        (l) => l.patronId === activePatron.id && l.status === 'returned'
      ),
    [loans, activePatron.id]
  );

  const patronActiveHolds = useMemo(
    () =>
      holds.filter(
        (h) =>
          h.patronId === activePatron.id &&
          (h.status === 'waiting' || h.status === 'ready')
      ),
    [holds, activePatron.id]
  );

  const handleRenew = (loanId: string) => {
    const res = renewLoan(loanId);
    onNotify(res.ok, res.message);
  };

  const handleCancelHold = (holdId: string) => {
    const res = cancelHold(holdId);
    onNotify(res.ok, res.message);
  };

  const handleClearFines = () => {
    const res = settlePatronFines(
      activePatron.id,
      'Patron M-Pesa / Self-Service'
    );
    onNotify(res.ok, res.message);
  };

  return (
    <div className="space-y-6">
      {/* Patron Identity & Switcher Header */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#16653E]">
            Patron Self-Service Portal · {standing.rule.label}
          </p>
          <h1 className="font-display text-2xl font-semibold text-neutral-900 mt-1">
            {activePatron.name}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            <span className="font-mono text-neutral-800">
              {activePatron.regNumber}
            </span>
            <span className="mx-2 text-neutral-300">·</span>
            <span>{activePatron.department}</span>
            <span className="mx-2 text-neutral-300">·</span>
            <span>{activePatron.school}</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
          <label className="text-xs font-medium text-neutral-600 whitespace-nowrap">
            Switch Demo Patron:
          </label>
          <select
            value={activePatron.id}
            onChange={(e) => setActivePatronId(e.target.value)}
            aria-label="Select demo patron account"
            className="py-2 px-3 text-sm bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg text-neutral-900 focus:bg-white focus:border-[#16653E] focus:outline-none"
          >
            {patrons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.regNumber})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 4-Column Standing KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <span className="text-xs font-medium text-neutral-500">
            Active Borrowed Quota
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
              {standing.activeCount} / {standing.rule.maxBooks}
            </span>
            <span
              className={`text-xs font-medium ${
                standing.isAtLimit ? 'text-[#B45309]' : 'text-[#15803D]'
              }`}
            >
              {standing.isAtLimit
                ? 'Quota Full'
                : `${standing.remainingQuota} remaining`}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-neutral-500">
            {standing.rule.openShelfDays}-day Open-Shelf ·{' '}
            {standing.rule.shortLoanHours}-hr Short Loan
          </p>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <span className="text-xs font-medium text-neutral-500">
            Account Borrowing Standing
          </span>
          <div className="mt-2 flex items-center gap-2">
            {standing.isBlocked ? (
              <>
                <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0" />
                <span className="text-lg font-semibold text-[#B91C1C]">
                  Borrowing Restricted
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
                <span className="text-lg font-semibold text-[#15803D]">
                  Good Standing
                </span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs text-neutral-500">
            {standing.overdueCount > 0
              ? `${standing.overdueCount} overdue item(s) blocking checkout`
              : standing.isAtLimit
              ? 'Return a volume to borrow more'
              : 'Cleared for Open-Shelf & Short Loan'}
          </p>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <span className="text-xs font-medium text-neutral-500">
            Reservation Holds
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
              {patronActiveHolds.length}
            </span>
            <span className="text-xs text-neutral-500">
              {
                patronActiveHolds.filter((h) => h.status === 'ready').length
              }{' '}
              ready for pickup
            </span>
          </div>
          <p className="mt-1.5 text-xs text-neutral-500">
            Pickup at Ground Floor Circulation Desk
          </p>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <span className="text-xs font-medium text-neutral-500">
            Accrued Overdue Fines
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span
              className={`text-2xl font-semibold font-mono tabular-nums ${
                standing.unpaidFinesKes > 0
                  ? 'text-[#B91C1C]'
                  : 'text-neutral-900'
              }`}
            >
              {formatKes(standing.unpaidFinesKes)}
            </span>
            {standing.unpaidFinesKes > 0 && (
              <button
                type="button"
                onClick={handleClearFines}
                className="text-xs font-semibold text-[#0D3B26] hover:underline whitespace-nowrap shrink-0"
              >
                Pay Now
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-neutral-500 tabular-nums">
            KES 20/day Open-Shelf · KES 50/hr Short Loan
          </p>
        </div>
      </section>

      {/* Overdue / Fine Alert Banner */}
      {(standing.overdueCount > 0 || standing.unpaidFinesKes > 0) && (
        <section className="bg-red-50 border border-red-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[#991B1B]">
                Overdue Items & Fine Balance Detected (
                {formatKes(standing.unpaidFinesKes)})
              </h2>
              <p className="text-xs text-red-800 mt-1 leading-relaxed">
                New checkouts and online renewals are paused until overdue books
                are returned to the Ground Floor Circulation Desk and unpaid KES
                fines are settled.
              </p>
            </div>
          </div>
          {standing.unpaidFinesKes > 0 && (
            <button
              type="button"
              onClick={handleClearFines}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-red-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Settle {formatKes(standing.unpaidFinesKes)}
            </button>
          )}
        </section>
      )}

      {/* Borrowed Books & History Table */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5EAE6] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F2F4F1] rounded-lg">
            <button
              type="button"
              onClick={() => setLoanTab('active')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                loanTab === 'active'
                  ? 'bg-[#0D3B26] text-white'
                  : 'text-neutral-700 hover:text-neutral-900'
              }`}
            >
              Current Borrowings ({patronActiveLoans.length})
            </button>
            <button
              type="button"
              onClick={() => setLoanTab('history')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                loanTab === 'history'
                  ? 'bg-[#0D3B26] text-white'
                  : 'text-neutral-700 hover:text-neutral-900'
              }`}
            >
              Returned History ({patronReturnedLoans.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateOpac('all')}
            className="px-3.5 py-2 text-xs font-semibold text-[#0D3B26] bg-[#E6F2EC] hover:bg-[#D2E8DC] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Browse OPAC Catalog
          </button>
        </div>

        {loanTab === 'active' ? (
          patronActiveLoans.length === 0 ? (
            <div className="p-10 text-center">
              <BookOpen className="w-8 h-8 text-neutral-300 mx-auto" />
              <p className="mt-2.5 text-sm font-medium text-neutral-900">
                No books currently checked out
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                You can borrow up to {standing.rule.maxBooks} titles from the
                Open-Shelf and Short Loan collections.
              </p>
              <button
                type="button"
                onClick={() => onNavigateOpac('all')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors"
              >
                Find a Book in OPAC
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAE6] bg-[#F8F9F7] text-xs font-semibold text-neutral-600">
                    <th className="py-3 px-5">Resource & Call Number</th>
                    <th className="py-3 px-4">Collection</th>
                    <th className="py-3 px-4">Due Date & Countdown</th>
                    <th className="py-3 px-4 text-right">Accrued Fine</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF2EE] text-sm">
                  {patronActiveLoans.map((loan) => {
                    const resource = resourceMap.get(loan.resourceId);
                    if (!resource) return null;
                    const timeInfo = formatTimeRemaining(
                      loan.dueAt,
                      resource.collectionType,
                      now
                    );
                    const fineKes = getLoanUnpaidFineKes(loan, resource, now);
                    const renewCheck = validateRenewalEligibility(
                      loan,
                      activePatron,
                      resource,
                      loans,
                      resources,
                      holds,
                      now
                    );

                    return (
                      <tr
                        key={loan.id}
                        className="hover:bg-[#FAFBF9] transition-colors"
                      >
                        <td className="py-3.5 px-5 max-w-sm">
                          <p className="font-semibold text-neutral-900 leading-snug">
                            {resource.title}
                          </p>
                          <p className="text-xs text-neutral-500 mt-0.5 font-mono tabular-nums">
                            {resource.callNumber} · {resource.accessionNumber} ·{' '}
                            {resource.floorLocation}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-neutral-700 whitespace-nowrap">
                          {COLLECTION_SHORT_LABELS[resource.collectionType]}
                          {loan.renewCount > 0 && (
                            <span className="block text-neutral-500 mt-0.5 tabular-nums">
                              Renewed {loan.renewCount}×
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-mono text-xs text-neutral-800 tabular-nums">
                            {new Date(loan.dueAt).toLocaleString('en-KE', {
                              dateStyle: 'medium',
                              timeStyle:
                                resource.collectionType === 'short_loan'
                                  ? 'short'
                                  : undefined,
                            })}
                          </p>
                          <p
                            className={`text-xs font-medium mt-0.5 inline-flex items-center gap-1 ${
                              timeInfo.isOverdue
                                ? 'text-[#B91C1C]'
                                : timeInfo.isDueSoon
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                            }`}
                          >
                            <Clock className="w-3 h-3 shrink-0" />
                            {timeInfo.text}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              fineKes > 0
                                ? 'text-[#B91C1C]'
                                : 'text-neutral-500'
                            }
                          >
                            {formatKes(fineKes)}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleRenew(loan.id)}
                            title={
                              renewCheck.allowed
                                ? 'Extend loan period'
                                : renewCheck.reason
                            }
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                              renewCheck.allowed
                                ? 'bg-[#E6F2EC] text-[#0D3B26] hover:bg-[#D2E8DC]'
                                : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200'
                            }`}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Renew
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : patronReturnedLoans.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            No returned loans recorded in this session yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAE6] bg-[#F8F9F7] text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-5">Resource</th>
                  <th className="py-3 px-4">Borrowed</th>
                  <th className="py-3 px-4">Returned</th>
                  <th className="py-3 px-5 text-right">Fines Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2EE] text-sm">
                {patronReturnedLoans.map((loan) => {
                  const resource = resourceMap.get(loan.resourceId);
                  if (!resource) return null;
                  return (
                    <tr key={loan.id}>
                      <td className="py-3 px-5">
                        <p className="font-medium text-neutral-900">
                          {resource.title}
                        </p>
                        <p className="text-xs text-neutral-500 font-mono">
                          {resource.accessionNumber}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-neutral-600 tabular-nums">
                        {new Date(loan.borrowedAt).toLocaleDateString('en-KE')}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-neutral-600 tabular-nums">
                        {loan.returnedAt
                          ? new Date(loan.returnedAt).toLocaleDateString(
                              'en-KE'
                            )
                          : '—'}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-xs text-neutral-800 tabular-nums">
                        {formatKes(loan.finePaidKes)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active Reservations & Campus Quick Access Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#DCE2DD] rounded-xl p-5">
          <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
            <h2 className="text-base font-semibold text-neutral-900">
              Active Reservations & Holds
            </h2>
            <span className="text-xs text-neutral-500 tabular-nums">
              {patronActiveHolds.length} active
            </span>
          </div>

          {patronActiveHolds.length === 0 ? (
            <div className="py-8 text-center">
              <Bookmark className="w-6 h-6 text-neutral-300 mx-auto" />
              <p className="mt-2 text-sm text-neutral-600">
                No active holds placed. Reserve checked-out titles directly from
                the OPAC.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFF2EE] mt-2">
              {patronActiveHolds.map((hold) => {
                const res = resourceMap.get(hold.resourceId);
                if (!res) return null;
                return (
                  <li
                    key={hold.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-neutral-900 truncate">
                        {res.title}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        <span className="font-mono">{res.callNumber}</span>
                        <span className="mx-1.5">·</span>
                        <span
                          className={
                            hold.status === 'ready'
                              ? 'text-[#15803D] font-semibold'
                              : 'text-[#B45309] font-medium'
                          }
                        >
                          {hold.status === 'ready'
                            ? 'Ready for pickup at Ground Floor Desk'
                            : 'In reservation queue (waiting for return)'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelHold(hold.id)}
                      className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Quick Access Directory to Library Floor Zones */}
        <section className="lg:col-span-5 bg-white border border-[#DCE2DD] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <h2 className="text-base font-semibold text-neutral-900">
                Chepkoilel Library Floor Quick Access
              </h2>
              <button
                type="button"
                onClick={onNavigateFloors}
                className="text-xs font-semibold text-[#16653E] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Compass className="w-3.5 h-3.5" />
                Full Floor Map
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => onNavigateOpac('Ground Floor')}
                className="w-full text-left p-3 rounded-lg bg-[#F2F8F5] hover:bg-[#E6F2EC] border border-[#CFE3D7] transition-colors"
              >
                <p className="font-semibold text-[#0D3B26]">
                  Ground Floor · PWD / Physically Challenged Reading Area
                </p>
                <p className="text-neutral-600 mt-0.5">
                  Step-free access, assistive JAWS/NVDA workstations, and Main
                  Circulation Desk.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigateOpac('1st Floor')}
                className="w-full text-left p-3 rounded-lg bg-[#F8F9F7] hover:bg-neutral-100 border border-[#E5EAE6] transition-colors"
              >
                <p className="font-semibold text-neutral-900">
                  1st Floor · ICT & Systems Section + Reference ("Ref.")
                </p>
                <p className="text-neutral-600 mt-0.5">
                  60 academic PCs, MyLOFT onboarding, and 24-hour Short Loan
                  Counter.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigateOpac('2nd Floor')}
                className="w-full text-left p-3 rounded-lg bg-[#F8F9F7] hover:bg-neutral-100 border border-[#E5EAE6] transition-colors"
              >
                <p className="font-semibold text-neutral-900">
                  2nd Floor · Past Examination Papers & STEM/Agriculture Stacks
                </p>
                <p className="text-neutral-600 mt-0.5">
                  Course-code exam binders (COM 215, AGR 101) & Open-Shelf books.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigateOpac('3rd Floor')}
                className="w-full text-left p-3 rounded-lg bg-[#F8F9F7] hover:bg-neutral-100 border border-[#E5EAE6] transition-colors"
              >
                <p className="font-semibold text-neutral-900">
                  3rd Floor · Postgraduate Thesis Archive, Bindery & Quiet Study
                </p>
                <p className="text-neutral-600 mt-0.5">
                  Education, Environmental Studies, Economics & Silent Reading
                  Hall.
                </p>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
