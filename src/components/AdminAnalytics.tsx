import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookCopy,
  CheckCircle2,
  Coins,
  GraduationCap,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { OVERDUE_TREND_SERIES } from '../data/seedData';
import { PatronCategory } from '../types/library';
import {
  BORROWING_RULES,
  COLLECTION_SHORT_LABELS,
  formatKes,
  getLoanUnpaidFineKes,
} from '../utils/borrowingRules';

export const AdminAnalytics: React.FC = () => {
  const { resources, patrons, loans, theses, logs } = useLibrary();
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const now = new Date();
  const resourceMap = useMemo(
    () => new Map(resources.map((r) => [r.id, r])),
    [resources]
  );
  const patronMap = useMemo(
    () => new Map(patrons.map((p) => [p.id, p])),
    [patrons]
  );

  const metrics = useMemo(() => {
    const totalPhysicalVolumes = resources
      .filter(
        (r) =>
          r.collectionType !== 'repository' &&
          r.collectionType !== 'past_paper'
      )
      .reduce((sum, r) => sum + r.totalCopies, 0);

    const activeLoans = loans.filter((l) => l.status === 'active');
    const overdueLoans = activeLoans.filter(
      (l) => new Date(l.dueAt).getTime() < now.getTime()
    );

    const unpaidFinesKes = loans.reduce(
      (sum, l) => sum + getLoanUnpaidFineKes(l, resourceMap.get(l.resourceId), now),
      0
    );
    const collectedFinesKes = patrons.reduce(
      (sum, p) => sum + p.paidFinesKes,
      0
    );

    const clearedTheses = theses.filter(
      (t) => t.clearanceStatus === 'Cleared'
    ).length;

    return {
      totalTitles: resources.length,
      totalPhysicalVolumes,
      activeLoansCount: activeLoans.length,
      overdueCount: overdueLoans.length,
      unpaidFinesKes,
      collectedFinesKes,
      clearedTheses,
      totalTheses: theses.length,
    };
  }, [resources, loans, patrons, theses, resourceMap, now]);

  const loansByCategory = useMemo(() => {
    const categories: PatronCategory[] = [
      'undergraduate',
      'postgraduate',
      'teaching_admin',
      'non_teaching',
      'researcher',
    ];
    const activeLoans = loans.filter((l) => l.status === 'active');
    const maxCount = Math.max(
      1,
      ...categories.map(
        (cat) =>
          activeLoans.filter(
            (l) => patronMap.get(l.patronId)?.category === cat
          ).length
      )
    );

    return categories.map((cat) => {
      const count = activeLoans.filter(
        (l) => patronMap.get(l.patronId)?.category === cat
      ).length;
      const overdue = activeLoans.filter(
        (l) =>
          patronMap.get(l.patronId)?.category === cat &&
          new Date(l.dueAt).getTime() < now.getTime()
      ).length;
      return {
        category: cat,
        label: BORROWING_RULES[cat].label,
        count,
        overdue,
        pctOfMax: Math.round((count / maxCount) * 100),
      };
    });
  }, [loans, patronMap, now]);

  const collectionBreakdown = useMemo(() => {
    const types = [
      'open_shelf',
      'short_loan',
      'reference',
      'past_paper',
      'repository',
    ] as const;
    return types.map((t) => {
      const items = resources.filter((r) => r.collectionType === t);
      return {
        type: t,
        label: COLLECTION_SHORT_LABELS[t],
        titles: items.length,
        copies: items.reduce((s, r) => s + r.totalCopies, 0),
      };
    });
  }, [resources]);

  // Append live December overdue count to trend series so chart reflects current state
  const trendData = useMemo(() => {
    return OVERDUE_TREND_SERIES.map((pt, idx) =>
      idx === OVERDUE_TREND_SERIES.length - 1
        ? {
            ...pt,
            overdueCount: Math.max(pt.overdueCount, metrics.overdueCount * 10),
            finesCollectedKes: pt.finesCollectedKes + metrics.collectedFinesKes,
          }
        : pt
    );
  }, [metrics.overdueCount, metrics.collectedFinesKes]);

  const maxOverdueTrend = Math.max(
    1,
    ...trendData.map((d) => d.overdueCount)
  );

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Catalog Holdings</span>
            <BookCopy className="w-4 h-4 text-[#16653E]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {metrics.totalTitles} Titles
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {metrics.totalPhysicalVolumes} physical print volumes across 4
            floors
          </p>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Active Circulation</span>
            <CheckCircle2 className="w-4 h-4 text-[#16653E]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {metrics.activeLoansCount} Loans
          </p>
          <p
            className={`mt-1 text-xs font-medium tabular-nums ${
              metrics.overdueCount > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
            }`}
          >
            {metrics.overdueCount} currently overdue
          </p>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Overdue Fines Ledger</span>
            <Coins className="w-4 h-4 text-[#B45309]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {formatKes(metrics.unpaidFinesKes)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            Unpaid · {formatKes(metrics.collectedFinesKes)} collected in session
          </p>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Thesis Clearance</span>
            <GraduationCap className="w-4 h-4 text-[#16653E]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {metrics.clearedTheses} / {metrics.totalTheses} Cleared
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {metrics.totalTheses - metrics.clearedTheses} awaiting review or
            revision
          </p>
        </div>
      </section>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Loans by Patron Category */}
        <section className="lg:col-span-6 bg-white border border-[#DCE2DD] rounded-xl p-5 sm:p-6">
          <div className="border-b border-[#E5EAE6] pb-3">
            <h2 className="text-base font-semibold text-neutral-900">
              Active Loans by Patron Category
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Distribution of checked-out items across Chepkoilel user quotas
            </p>
          </div>

          <div className="mt-5 space-y-4">
            {loansByCategory.map((row) => (
              <div key={row.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-800">
                    {row.label}
                  </span>
                  <span className="font-mono text-neutral-700 tabular-nums">
                    <strong className="text-neutral-900">{row.count}</strong>{' '}
                    active
                    {row.overdue > 0 && (
                      <span className="text-[#B91C1C] ml-1.5">
                        ({row.overdue} overdue)
                      </span>
                    )}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EFF2EE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#16653E] rounded-full transition-all duration-300"
                    style={{
                      width: `${row.count === 0 ? 0 : Math.max(6, row.pctOfMax)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Overdue & Fine Trends Visualization */}
        <section className="lg:col-span-6 bg-white border border-[#DCE2DD] rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EAE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Overdue Returns & Fine Collection Trend
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                6-month academic term overview (Jul – Dec 2026)
              </p>
            </div>
            {hoveredMonth && (
              <div className="text-right text-xs font-mono tabular-nums">
                {(() => {
                  const pt = trendData.find((d) => d.month === hoveredMonth);
                  if (!pt) return null;
                  return (
                    <>
                      <span className="font-semibold text-neutral-900">
                        {pt.month}: {pt.overdueCount} late
                      </span>
                      <span className="block text-[#B45309]">
                        {formatKes(pt.finesCollectedKes)}
                      </span>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="mt-5">
            <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
              {trendData.map((pt) => {
                const heightPct = Math.round(
                  (pt.overdueCount / maxOverdueTrend) * 100
                );
                const isPeak = pt.month === 'Nov';
                return (
                  <div
                    key={pt.month}
                    onMouseEnter={() => setHoveredMonth(pt.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="flex flex-col items-center h-full justify-end group"
                  >
                    <span className="text-[11px] font-mono text-neutral-600 mb-1 tabular-nums">
                      {pt.overdueCount}
                    </span>
                    <div className="w-full max-w-[38px] bg-[#EFF2EE] rounded-t-md h-32 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-md transition-colors ${
                          isPeak
                            ? 'bg-[#B45309]'
                            : 'bg-[#0D3B26] group-hover:bg-[#16653E]'
                        }`}
                        style={{ height: `${Math.max(12, heightPct)}%` }}
                      />
                    </div>
                    <span className="mt-2 text-xs font-medium text-neutral-700">
                      {pt.month}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-500 tabular-nums">
                      {(pt.finesCollectedKes / 1000).toFixed(1)}k
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-neutral-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
              November end-of-semester examination peak increases Short Loan
              overdue turnover.
            </p>
          </div>
        </section>
      </div>

      {/* Collection Summary & Live Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-[#DCE2DD] rounded-xl p-5">
          <h2 className="text-base font-semibold text-neutral-900 border-b border-[#E5EAE6] pb-3">
            Holdings by Collection Category
          </h2>
          <div className="mt-3 divide-y divide-[#EFF2EE] text-sm">
            {collectionBreakdown.map((c) => (
              <div
                key={c.type}
                className="py-2.5 flex items-center justify-between"
              >
                <span className="text-neutral-800 font-medium">{c.label}</span>
                <span className="font-mono text-xs text-neutral-600 tabular-nums">
                  <strong className="text-neutral-900">{c.titles}</strong>{' '}
                  titles · {c.copies} copies
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-[#DCE2DD] rounded-xl p-5">
          <h2 className="text-base font-semibold text-neutral-900 border-b border-[#E5EAE6] pb-3">
            Recent Circulation & Desk Audit Log
          </h2>
          <ul className="mt-3 divide-y divide-[#EFF2EE] max-h-60 overflow-y-auto text-xs">
            {logs.slice(0, 8).map((entry) => (
              <li
                key={entry.id}
                className="py-2.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-neutral-800 font-medium leading-snug">
                    {entry.summary}
                  </p>
                  <p className="text-neutral-500 mt-0.5">{entry.actor}</p>
                </div>
                <span className="font-mono text-neutral-400 shrink-0 tabular-nums">
                  {new Date(entry.timestamp).toLocaleTimeString('en-KE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
