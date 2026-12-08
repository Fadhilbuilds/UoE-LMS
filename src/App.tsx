import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookMarked,
  BookOpen,
  Compass,
  FolderKanban,
  GraduationCap,
  Library,
  Menu,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { FloorLevel, UserRole } from './types/library';
import { OpacCatalog } from './components/OpacCatalog';
import { PatronDashboard } from './components/PatronDashboard';
import { FloorDirectory } from './components/FloorDirectory';
import { AdminAnalytics } from './components/AdminAnalytics';
import { CirculationDesk } from './components/CirculationDesk';
import { CatalogManager } from './components/CatalogManager';
import { ThesisClearanceTracker } from './components/ThesisClearanceTracker';
import { ToastMessage, ToastNotice } from './components/ToastNotice';
import { ConfirmDialog } from './components/ConfirmDialog';
import { getPatronStanding } from './utils/borrowingRules';

type AppTab =
  | 'opac'
  | 'patron_portal'
  | 'floors'
  | 'admin_analytics'
  | 'circulation'
  | 'catalog'
  | 'theses';

const TAB_TITLES: Record<AppTab, string> = {
  opac: 'Online Public Access Catalog (OPAC)',
  patron_portal: 'My Borrowings, Holds & Fines',
  floors: '4-Level Campus Floor Directory',
  admin_analytics: 'Library Analytics Overview',
  circulation: 'Circulation Desk (Check-Out & Check-In)',
  catalog: 'Catalog & Inventory Management',
  theses: 'Postgraduate Thesis Clearance Tracker',
};

const LibraryWorkspace: React.FC = () => {
  const {
    role,
    setRole,
    activePatron,
    loans,
    resources,
    theses,
    resetDemoData,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<AppTab>(
    role === 'librarian' ? 'admin_analytics' : 'opac'
  );
  const [opacFloorFilter, setOpacFloorFilter] = useState<FloorLevel | 'all'>(
    'all'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (ok: boolean, message: string) => {
    const id = String(Date.now());
    setToast({ id, ok, message });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5000);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setMobileMenuOpen(false);
    if (nextRole === 'librarian') {
      setActiveTab('admin_analytics');
      showToast(
        true,
        'Switched to Librarian / Admin Desk View (Full circulation, inventory, analytics & thesis clearance).'
      );
    } else {
      setActiveTab('patron_portal');
      showToast(
        true,
        `Switched to Patron View (${activePatron.name} · ${activePatron.regNumber}).`
      );
    }
  };

  const navigateToOpacFloor = (floor: FloorLevel | 'all' = 'all') => {
    setOpacFloorFilter(floor);
    setActiveTab('opac');
    setMobileMenuOpen(false);
  };

  const standing = getPatronStanding(activePatron, loans, resources);
  const activeLoansTotal = loans.filter((l) => l.status === 'active').length;
  const pendingThesesCount = theses.filter(
    (t) => t.clearanceStatus !== 'Cleared'
  ).length;

  const patronNav: { id: AppTab; label: string; icon: React.ReactNode; meta?: string }[] = [
    {
      id: 'opac',
      label: 'OPAC Catalog',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
      meta: `${resources.length}`,
    },
    {
      id: 'patron_portal',
      label: 'My Borrowings',
      icon: <BookMarked className="w-4 h-4 shrink-0" />,
      meta: `${standing.activeCount}/${standing.rule.maxBooks}`,
    },
    {
      id: 'floors',
      label: '4-Level Floor Guide',
      icon: <Compass className="w-4 h-4 shrink-0" />,
    },
  ];

  const librarianNav: { id: AppTab; label: string; icon: React.ReactNode; meta?: string }[] = [
    {
      id: 'admin_analytics',
      label: 'Analytics Overview',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'circulation',
      label: 'Circulation Desk',
      icon: <ArrowLeftRight className="w-4 h-4 shrink-0" />,
      meta: `${activeLoansTotal}`,
    },
    {
      id: 'catalog',
      label: 'Catalog & Inventory',
      icon: <FolderKanban className="w-4 h-4 shrink-0" />,
      meta: `${resources.length}`,
    },
    {
      id: 'theses',
      label: 'Thesis Clearance',
      icon: <GraduationCap className="w-4 h-4 shrink-0" />,
      meta: `${pendingThesesCount}`,
    },
    {
      id: 'opac',
      label: 'OPAC Catalog',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
  ];

  const navItems = role === 'librarian' ? librarianNav : patronNav;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#08291A] text-white">
      {/* University Brand */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#134E33] border border-[#FCD34D]/35 flex items-center justify-center shrink-0">
            <Library className="w-5 h-5 text-[#FCD34D]" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-white truncate">
              Chepkoilel Library
            </p>
            <p className="text-[11px] text-emerald-100/70 truncate">
              University of Eldoret
            </p>
          </div>
        </div>

        {/* Role-Based Access Switcher */}
        <div className="mt-4">
          <p className="text-[11px] font-medium text-emerald-100/70 mb-1.5">
            Access Perspective
          </p>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#051B11] rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => handleRoleSwitch('patron')}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                role === 'patron'
                  ? 'bg-[#16653E] text-white'
                  : 'text-emerald-100/75 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              Patron
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('librarian')}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                role === 'librarian'
                  ? 'bg-[#B45309] text-white'
                  : 'text-emerald-100/75 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Librarian
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Library workspace navigation"
        className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                isActive
                  ? 'bg-[#134E33] text-white'
                  : 'text-emerald-100/80 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <span className={isActive ? 'text-[#FCD34D]' : 'text-emerald-200/75'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.meta && (
                <span className="font-mono text-[11px] text-emerald-100/75 tabular-nums shrink-0">
                  {item.meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Session Context & Reset Demo Data */}
      <div className="p-4 border-t border-white/10 space-y-3 text-xs">
        <div className="bg-[#051B11] border border-white/10 rounded-lg p-3">
          <p className="text-[11px] text-emerald-100/65">
            {role === 'librarian' ? 'Signed in as Staff Admin' : 'Active Patron Account'}
          </p>
          <p className="font-semibold text-white mt-0.5 truncate">
            {role === 'librarian'
              ? 'Chief Circulation Librarian'
              : activePatron.name}
          </p>
          <p className="font-mono text-[11px] text-[#FCD34D] mt-0.5 truncate">
            {role === 'librarian'
              ? 'Ground Floor Admin Desk'
              : `${activePatron.regNumber} · ${standing.rule.shortLabel}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="w-full py-2 px-3 rounded-lg border border-white/15 hover:bg-white/10 text-emerald-100 text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8F6] text-neutral-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-1.5 text-emerald-100 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#DCE2DD] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-neutral-700 hover:bg-neutral-100 rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-neutral-500 whitespace-nowrap shrink-0">
                Chepkoilel Library
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline text-neutral-300"
              >
                /
              </span>
              <span className="font-semibold text-neutral-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {role === 'patron' ? (
              <button
                type="button"
                onClick={() =>
                  setActiveTab(
                    activeTab === 'patron_portal' ? 'opac' : 'patron_portal'
                  )
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {activeTab === 'patron_portal'
                  ? 'Search OPAC'
                  : `My Borrowings (${standing.activeCount}/${standing.rule.maxBooks})`}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setActiveTab(
                    activeTab === 'circulation'
                      ? 'theses'
                      : 'circulation'
                  )
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {activeTab === 'circulation'
                  ? 'Thesis Clearance'
                  : 'Open Circulation Desk'}
              </button>
            )}
          </div>
        </header>

        {/* Active Workspace View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'opac' && (
            <OpacCatalog
              initialFloorFilter={opacFloorFilter}
              onNotify={showToast}
            />
          )}
          {activeTab === 'patron_portal' && (
            <PatronDashboard
              onNavigateOpac={navigateToOpacFloor}
              onNavigateFloors={() => setActiveTab('floors')}
              onNotify={showToast}
            />
          )}
          {activeTab === 'floors' && (
            <FloorDirectory onBrowseFloor={navigateToOpacFloor} />
          )}
          {activeTab === 'admin_analytics' && <AdminAnalytics />}
          {activeTab === 'circulation' && (
            <CirculationDesk onNotify={showToast} />
          )}
          {activeTab === 'catalog' && <CatalogManager onNotify={showToast} />}
          {activeTab === 'theses' && (
            <ThesisClearanceTracker onNotify={showToast} />
          )}
        </main>

        {/* Quiet Institutional Footer */}
        <footer className="border-t border-[#E5EAE6] bg-white px-6 py-4 text-xs text-neutral-500 flex flex-wrap items-center justify-between gap-3">
          <span>
            Chepkoilel University Library (University of Eldoret – Chepkoilel
            Campus, Eldoret, Kenya)
          </span>
          <span className="tabular-nums">
            Borrowing Fines: KES 20/day (Open-Shelf) · KES 50/hour (Short Loan)
          </span>
        </footer>
      </div>

      {/* Confirmation Dialog for Resetting Demo Data */}
      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Demo Data to Initial State?"
        description="This will restore all pre-seeded Chepkoilel University books, past examination papers, patron loans, reservation holds, KES fines, and postgraduate thesis submissions in localStorage."
        confirmLabel="Reset Demo Data"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmResetOpen(false);
          showToast(
            true,
            'All Chepkoilel Library demo records have been restored to their initial state.'
          );
        }}
      />

      <ToastNotice toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};

export default function App() {
  return (
    <LibraryProvider>
      <LibraryWorkspace />
    </LibraryProvider>
  );
}
