import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Search,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import {
  COLLECTION_SHORT_LABELS,
  formatKes,
  formatTimeRemaining,
  getLoanUnpaidFineKes,
  getPatronStanding,
  validateCheckoutEligibility,
} from '../utils/borrowingRules';

interface CirculationDeskProps {
  onNotify: (ok: boolean, message: string) => void;
}

export const CirculationDesk: React.FC<CirculationDeskProps> = ({
  onNotify,
}) => {
  const {
    patrons,
    resources,
    loans,
    holds,
    checkoutResource,
    checkinLoan,
    settlePatronFines,
  } = useLibrary();

  // Check-Out state
  const [regInput, setRegInput] = useState('SC/COM/0012/23');
  const [accessionInput, setAccessionInput] = useState('CHEP-2024-0101');

  // Check-In state
  const [returnInput, setReturnInput] = useState('');
  const [collectFineOnReturn, setCollectFineOnReturn] = useState(true);

  // Active ledger filter
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<
    'all' | 'overdue' | 'on_time'
  >('all');

  const now = new Date();
  const resourceMap = useMemo(
    () => new Map(resources.map((r) => [r.id, r])),
    [resources]
  );
  const patronMap = useMemo(
    () => new Map(patrons.map((p) => [p.id, p])),
    [patrons]
  );

  // Match patron by regNumber (case-insensitive)
  const matchedPatron = useMemo(() => {
    const q = regInput.trim().toLowerCase();
    if (!q) return null;
    return (
      patrons.find(
        (p) =>
          p.regNumber.toLowerCase() === q ||
          p.regNumber.toLowerCase().includes(q)
      ) || null
    );
  }, [patrons, regInput]);

  // Match resource by accessionNumber or barcode
  const matchedResource = useMemo(() => {
    const q = accessionInput.trim().toLowerCase();
    if (!q) return null;
    return (
      resources.find(
        (r) =>
          r.accessionNumber.toLowerCase() === q ||
          r.barcode.toLowerCase() === q ||
          r.accessionNumber.toLowerCase().includes(q)
      ) || null
    );
  }, [resources, accessionInput]);

  const checkoutValidation = useMemo(() => {
    if (!matchedPatron || !matchedResource) return null;
    return validateCheckoutEligibility(
      matchedPatron,
      matchedResource,
      loans,
      resources,
      holds,
      now
    );
  }, [matchedPatron, matchedResource, loans, resources, holds, now]);

  const patronStanding = useMemo(() => {
    if (!matchedPatron) return null;
    return getPatronStanding(matchedPatron, loans, resources, now);
  }, [matchedPatron, loans, resources, now]);

  // Match active loan for Check-In by accession/barcode/loanId
  const activeLoans = useMemo(
    () => loans.filter((l) => l.status === 'active'),
    [loans]
  );

  const matchedCheckinLoan = useMemo(() => {
    const q = returnInput.trim().toLowerCase();
    if (!q) return null;
    return (
      activeLoans.find((l) => {
        const res = resourceMap.get(l.resourceId);
        const pat = patronMap.get(l.patronId);
        return (
          res?.accessionNumber.toLowerCase() === q ||
          res?.barcode.toLowerCase() === q ||
          (pat?.regNumber.toLowerCase() === q && true)
        );
      }) || null
    );
  }, [activeLoans, returnInput, resourceMap, patronMap]);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedPatron) {
      onNotify(false, 'Enter a valid Student/Staff Registration Number.');
      return;
    }
    if (!matchedResource) {
      onNotify(false, 'Enter a valid Book Accession or Barcode Number.');
      return;
    }
    const res = checkoutResource(
      matchedPatron.id,
      matchedResource.id,
      'Ground Floor Circulation Desk'
    );
    onNotify(res.ok, res.message);
  };

  const handleCheckinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedCheckinLoan) {
      onNotify(
        false,
        'No active loan matches that Accession or Barcode number.'
      );
      return;
    }
    const res = checkinLoan(
      matchedCheckinLoan.id,
      collectFineOnReturn,
      'Ground Floor Circulation Desk'
    );
    onNotify(res.ok, res.message);
    if (res.ok) {
      setReturnInput('');
    }
  };

  const filteredActiveLoans = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return activeLoans.filter((loan) => {
      const res = resourceMap.get(loan.resourceId);
      const pat = patronMap.get(loan.patronId);
      if (!res || !pat) return false;
      const isOverdue = new Date(loan.dueAt).getTime() < now.getTime();
      if (ledgerFilter === 'overdue' && !isOverdue) return false;
      if (ledgerFilter === 'on_time' && isOverdue) return false;
      if (!q) return true;
      return (
        pat.name.toLowerCase().includes(q) ||
        pat.regNumber.toLowerCase().includes(q) ||
        res.title.toLowerCase().includes(q) ||
        res.accessionNumber.toLowerCase().includes(q)
      );
    });
  }, [activeLoans, ledgerSearch, ledgerFilter, resourceMap, patronMap, now]);

  return (
    <div className="space-y-6">
      {/* Quick Check-Out & Quick Check-In Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quick Check-Out */}
        <section className="lg:col-span-7 bg-white border border-[#DCE2DD] rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-[#16653E]" />
                Quick Check-Out (Issue Book)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Enforces Chepkoilel University borrowing limits, Reference blocks,
                and overdue locks
              </p>
            </div>
          </div>

          <form onSubmit={handleCheckoutSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Patron Reg / Staff Number
                </label>
                <input
                  type="text"
                  value={regInput}
                  onChange={(e) => setRegInput(e.target.value)}
                  placeholder="e.g. SC/COM/0012/23"
                  className="w-full py-2 px-3 text-sm font-mono bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg focus:bg-white focus:border-[#16653E] focus:outline-none"
                />
                <select
                  value={matchedPatron?.regNumber || ''}
                  onChange={(e) => setRegInput(e.target.value)}
                  aria-label="Quick select patron"
                  className="mt-1.5 w-full py-1.5 px-2.5 text-xs bg-white border border-[#E5EAE6] rounded-md text-neutral-700"
                >
                  <option value="">Quick pick patron...</option>
                  {patrons.map((p) => (
                    <option key={p.id} value={p.regNumber}>
                      {p.regNumber} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Book Accession / Barcode
                </label>
                <input
                  type="text"
                  value={accessionInput}
                  onChange={(e) => setAccessionInput(e.target.value)}
                  placeholder="e.g. CHEP-2024-0101"
                  className="w-full py-2 px-3 text-sm font-mono bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg focus:bg-white focus:border-[#16653E] focus:outline-none"
                />
                <select
                  value={matchedResource?.accessionNumber || ''}
                  onChange={(e) => setAccessionInput(e.target.value)}
                  aria-label="Quick select book"
                  className="mt-1.5 w-full py-1.5 px-2.5 text-xs bg-white border border-[#E5EAE6] rounded-md text-neutral-700"
                >
                  <option value="">Quick pick catalog item...</option>
                  {resources.map((r) => (
                    <option key={r.id} value={r.accessionNumber}>
                      {r.accessionNumber} — {r.title.slice(0, 42)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Patron & Validation Status */}
            {matchedPatron && patronStanding && (
              <div className="p-3.5 bg-[#F8F9F7] border border-[#E5EAE6] rounded-lg text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-neutral-900">
                    {matchedPatron.name} ({patronStanding.rule.label})
                  </span>
                  <span className="font-mono tabular-nums text-neutral-700">
                    Quota: {patronStanding.activeCount}/
                    {patronStanding.rule.maxBooks} · Overdue:{' '}
                    {patronStanding.overdueCount} · Fines:{' '}
                    {formatKes(patronStanding.unpaidFinesKes)}
                  </span>
                </div>
                {patronStanding.unpaidFinesKes > 0 && (
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[#B91C1C]">
                      Unpaid KES balance blocks new checkouts.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const r = settlePatronFines(
                          matchedPatron.id,
                          'Circulation Desk'
                        );
                        onNotify(r.ok, r.message);
                      }}
                      className="text-xs font-semibold text-[#0D3B26] hover:underline inline-flex items-center gap-1"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      Clear Fine Now
                    </button>
                  </div>
                )}
              </div>
            )}

            {checkoutValidation && (
              <div
                className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                  checkoutValidation.allowed
                    ? 'bg-[#F2F8F5] border-[#CFE3D7] text-[#0D3B26]'
                    : 'bg-red-50 border-red-200 text-[#991B1B]'
                }`}
              >
                {checkoutValidation.allowed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold">
                    {checkoutValidation.allowed
                      ? `Eligible · Due ${new Date(
                          checkoutValidation.dueAtIso!
                        ).toLocaleString('en-KE', {
                          dateStyle: 'medium',
                          timeStyle:
                            matchedResource?.collectionType === 'short_loan'
                              ? 'short'
                              : undefined,
                        })}`
                      : checkoutValidation.reason}
                  </p>
                  <p className="mt-0.5 opacity-85">
                    {checkoutValidation.ruleSummary}
                  </p>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!checkoutValidation?.allowed}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] disabled:bg-neutral-300 disabled:text-neutral-500 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Complete Check-Out
              </button>
            </div>
          </form>
        </section>

        {/* Quick Check-In */}
        <section className="lg:col-span-5 bg-white border border-[#DCE2DD] rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="border-b border-[#E5EAE6] pb-3">
              <h2 className="text-base font-semibold text-neutral-900 flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-[#B45309]" />
                Quick Check-In (Return Book)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Scan accession/barcode to calculate KES fines & release holds
              </p>
            </div>

            <form onSubmit={handleCheckinSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Returned Book Accession / Barcode
                </label>
                <input
                  type="text"
                  value={returnInput}
                  onChange={(e) => setReturnInput(e.target.value)}
                  placeholder="Scan or select active loan..."
                  className="w-full py-2 px-3 text-sm font-mono bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg focus:bg-white focus:border-[#16653E] focus:outline-none"
                />
                <select
                  value={
                    matchedCheckinLoan
                      ? resourceMap.get(matchedCheckinLoan.resourceId)
                          ?.accessionNumber || ''
                      : ''
                  }
                  onChange={(e) => setReturnInput(e.target.value)}
                  aria-label="Select active loan to return"
                  className="mt-1.5 w-full py-1.5 px-2.5 text-xs bg-white border border-[#E5EAE6] rounded-md text-neutral-700"
                >
                  <option value="">Select from {activeLoans.length} active loans...</option>
                  {activeLoans.map((l) => {
                    const r = resourceMap.get(l.resourceId);
                    const p = patronMap.get(l.patronId);
                    if (!r || !p) return null;
                    return (
                      <option key={l.id} value={r.accessionNumber}>
                        {r.accessionNumber} — {p.name} ({p.regNumber})
                      </option>
                    );
                  })}
                </select>
              </div>

              {matchedCheckinLoan && (() => {
                const r = resourceMap.get(matchedCheckinLoan.resourceId);
                const p = patronMap.get(matchedCheckinLoan.patronId);
                if (!r || !p) return null;
                const fine = getLoanUnpaidFineKes(matchedCheckinLoan, r, now);
                const time = formatTimeRemaining(
                  matchedCheckinLoan.dueAt,
                  r.collectionType,
                  now
                );
                return (
                  <div className="p-3.5 bg-[#F8F9F7] border border-[#E5EAE6] rounded-lg text-xs space-y-2">
                    <p className="font-semibold text-neutral-900">{r.title}</p>
                    <p className="text-neutral-600">
                      Borrower: {p.name} ({p.regNumber})
                    </p>
                    <div className="flex items-center justify-between pt-1 border-t border-neutral-200">
                      <span
                        className={
                          time.isOverdue
                            ? 'text-[#B91C1C] font-semibold'
                            : 'text-[#15803D] font-medium'
                        }
                      >
                        {time.text}
                      </span>
                      <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                        Fine: {formatKes(fine)}
                      </span>
                    </div>
                    {fine > 0 && (
                      <label className="flex items-center gap-2 pt-1 text-neutral-800">
                        <input
                          type="checkbox"
                          checked={collectFineOnReturn}
                          onChange={(e) =>
                            setCollectFineOnReturn(e.target.checked)
                          }
                          className="rounded border-neutral-300 text-[#0D3B26]"
                        />
                        <span>Collect {formatKes(fine)} fine upon return</span>
                      </label>
                    )}
                  </div>
                );
              })()}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={!matchedCheckinLoan}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#B45309] hover:bg-[#92400E] disabled:bg-neutral-300 disabled:text-neutral-500 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Check In Volume
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* Active Circulation Ledger Table */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5EAE6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Active Circulation & Overdue Ledger
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
              {activeLoans.length} active loans currently in circulation
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Filter patron, reg no, accession..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg focus:bg-white focus:border-[#16653E] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F2F4F1] rounded-lg">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'overdue', label: 'Overdue' },
                  { id: 'on_time', label: 'On Time' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLedgerFilter(t.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    ledgerFilter === t.id
                      ? 'bg-[#0D3B26] text-white'
                      : 'text-neutral-700 hover:text-neutral-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5EAE6] bg-[#F8F9F7] text-xs font-semibold text-neutral-600">
                <th className="py-3 px-5">Patron</th>
                <th className="py-3 px-4">Catalog Resource</th>
                <th className="py-3 px-4">Loan Type</th>
                <th className="py-3 px-4">Due Status</th>
                <th className="py-3 px-4 text-right">Fine (KES)</th>
                <th className="py-3 px-5 text-right">Desk Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EE] text-sm">
              {filteredActiveLoans.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-neutral-500"
                  >
                    No active loans match your filter.
                  </td>
                </tr>
              ) : (
                filteredActiveLoans.map((loan) => {
                  const res = resourceMap.get(loan.resourceId);
                  const pat = patronMap.get(loan.patronId);
                  if (!res || !pat) return null;
                  const time = formatTimeRemaining(
                    loan.dueAt,
                    res.collectionType,
                    now
                  );
                  const fineKes = getLoanUnpaidFineKes(loan, res, now);

                  return (
                    <tr key={loan.id} className="hover:bg-[#FAFBF9]">
                      <td className="py-3 px-5">
                        <p className="font-medium text-neutral-900">
                          {pat.name}
                        </p>
                        <p className="text-xs font-mono text-neutral-500">
                          {pat.regNumber}
                        </p>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="font-medium text-neutral-900 truncate">
                          {res.title}
                        </p>
                        <p className="text-xs font-mono text-neutral-500">
                          {res.accessionNumber} · {res.callNumber}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-700 whitespace-nowrap">
                        {COLLECTION_SHORT_LABELS[res.collectionType]}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            time.isOverdue
                              ? 'text-[#B91C1C]'
                              : time.isDueSoon
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          {time.text}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            fineKes > 0 ? 'text-[#B91C1C]' : 'text-neutral-500'
                          }
                        >
                          {formatKes(fineKes)}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            const r = checkinLoan(
                              loan.id,
                              true,
                              'Ground Floor Circulation Desk'
                            );
                            onNotify(r.ok, r.message);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0D3B26] bg-[#E6F2EC] hover:bg-[#D2E8DC] rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          {fineKes > 0
                            ? `Return & Collect ${formatKes(fineKes)}`
                            : 'Check In'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
