import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ActivityLogEntry,
  LibraryResource,
  LoanRecord,
  Patron,
  ReservationHold,
  ResourceStatus,
  ThesisSubmission,
  UserRole,
} from '../types/library';
import {
  createSeedHolds,
  createSeedLoans,
  createSeedLogs,
  createSeedPatrons,
  createSeedResources,
  createSeedTheses,
} from '../data/seedData';
import {
  getLoanUnpaidFineKes,
  validateCheckoutEligibility,
  validateRenewalEligibility,
} from '../utils/borrowingRules';

const STORAGE_KEY = 'chepkoilel_lms_state_v1';

interface PersistedState {
  role: UserRole;
  activePatronId: string;
  resources: LibraryResource[];
  patrons: Patron[];
  loans: LoanRecord[];
  holds: ReservationHold[];
  theses: ThesisSubmission[];
  logs: ActivityLogEntry[];
}

function buildInitialState(): PersistedState {
  return {
    role: 'patron',
    activePatronId: 'pat-01',
    resources: createSeedResources(),
    patrons: createSeedPatrons(),
    loans: createSeedLoans(),
    holds: createSeedHolds(),
    theses: createSeedTheses(),
    logs: createSeedLogs(),
  };
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (
      !Array.isArray(parsed.resources) ||
      !Array.isArray(parsed.patrons) ||
      !Array.isArray(parsed.loans)
    ) {
      return buildInitialState();
    }
    return {
      role: parsed.role === 'librarian' ? 'librarian' : 'patron',
      activePatronId: parsed.activePatronId || parsed.patrons[0]?.id || 'pat-01',
      resources: parsed.resources,
      patrons: parsed.patrons,
      loans: parsed.loans,
      holds: Array.isArray(parsed.holds) ? parsed.holds : [],
      theses: Array.isArray(parsed.theses) ? parsed.theses : createSeedTheses(),
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch {
    return buildInitialState();
  }
}

export interface ActionFeedback {
  ok: boolean;
  message: string;
}

interface LibraryContextValue extends PersistedState {
  activePatron: Patron;
  setRole: (role: UserRole) => void;
  setActivePatronId: (patronId: string) => void;
  checkoutResource: (
    patronId: string,
    resourceId: string,
    actorLabel?: string
  ) => ActionFeedback;
  checkinLoan: (
    loanId: string,
    collectFineNow: boolean,
    actorLabel?: string
  ) => ActionFeedback;
  renewLoan: (loanId: string) => ActionFeedback;
  placeHold: (patronId: string, resourceId: string) => ActionFeedback;
  cancelHold: (holdId: string) => ActionFeedback;
  settlePatronFines: (patronId: string, actorLabel?: string) => ActionFeedback;
  addResource: (
    newRes: Omit<LibraryResource, 'id' | 'availableCopies' | 'status'> & {
      status?: ResourceStatus;
    }
  ) => ActionFeedback;
  updateResource: (
    resourceId: string,
    updates: Partial<
      Pick<
        LibraryResource,
        | 'title'
        | 'author'
        | 'totalCopies'
        | 'availableCopies'
        | 'status'
        | 'floorLocation'
        | 'shelfBay'
        | 'collectionType'
      >
    >
  ) => ActionFeedback;
  addThesis: (
    submission: Omit<
      ThesisSubmission,
      'id' | 'submittedAt' | 'clearanceStatus' | 'clearedAt'
    >
  ) => ActionFeedback;
  updateThesis: (
    thesisId: string,
    updates: Partial<ThesisSubmission>
  ) => ActionFeedback;
  approveThesisClearance: (thesisId: string) => ActionFeedback;
  resetDemoData: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const activePatron =
    state.patrons.find((p) => p.id === state.activePatronId) ||
    state.patrons[0];

  const appendLog = (
    prevLogs: ActivityLogEntry[],
    action: ActivityLogEntry['action'],
    summary: string,
    actor: string
  ): ActivityLogEntry[] => {
    const entry: ActivityLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      action,
      summary,
      actor,
    };
    return [entry, ...prevLogs].slice(0, 40);
  };

  const setRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, role }));
  };

  const setActivePatronId = (activePatronId: string) => {
    setState((prev) => ({ ...prev, activePatronId }));
  };

  const checkoutResource = (
    patronId: string,
    resourceId: string,
    actorLabel = 'OPAC Self-Service'
  ): ActionFeedback => {
    const patron = state.patrons.find((p) => p.id === patronId);
    const resource = state.resources.find((r) => r.id === resourceId);
    if (!patron || !resource) {
      return { ok: false, message: 'Patron or catalog item not found.' };
    }

    const validation = validateCheckoutEligibility(
      patron,
      resource,
      state.loans,
      state.resources,
      state.holds
    );

    if (!validation.allowed || !validation.dueAtIso) {
      return {
        ok: false,
        message: validation.reason || 'Checkout blocked by library policy.',
      };
    }

    const newLoan: LoanRecord = {
      id: `loan-${Date.now()}`,
      resourceId: resource.id,
      patronId: patron.id,
      borrowedAt: new Date().toISOString(),
      dueAt: validation.dueAtIso,
      renewCount: 0,
      finePaidKes: 0,
      status: 'active',
    };

    setState((prev) => {
      const updatedHolds = prev.holds.map((h) =>
        h.resourceId === resource.id &&
        h.patronId === patron.id &&
        (h.status === 'waiting' || h.status === 'ready')
          ? { ...h, status: 'fulfilled' as const }
          : h
      );

      const updatedResources = prev.resources.map((r) => {
        if (r.id !== resource.id) return r;
        const nextAvailable = Math.max(0, r.availableCopies - 1);
        const remainingHolds = updatedHolds.some(
          (h) =>
            h.resourceId === r.id &&
            (h.status === 'waiting' || h.status === 'ready')
        );
        let nextStatus: ResourceStatus = r.status;
        if (nextAvailable === 0) {
          nextStatus = 'Checked Out';
        } else if (remainingHolds) {
          nextStatus = 'Reserved';
        } else {
          nextStatus = 'Available';
        }
        return {
          ...r,
          availableCopies: nextAvailable,
          status: nextStatus,
        };
      });

      return {
        ...prev,
        loans: [newLoan, ...prev.loans],
        holds: updatedHolds,
        resources: updatedResources,
        logs: appendLog(
          prev.logs,
          'CHECKOUT',
          `Checked out ${resource.accessionNumber} ("${resource.title}") to ${patron.name} (${patron.regNumber})`,
          actorLabel
        ),
      };
    });

    const formattedDue = new Date(validation.dueAtIso).toLocaleString('en-KE', {
      dateStyle: 'medium',
      timeStyle: resource.collectionType === 'short_loan' ? 'short' : undefined,
    });

    return {
      ok: true,
      message: `Checked out "${resource.title}" to ${patron.name}. Due ${formattedDue}.`,
    };
  };

  const checkinLoan = (
    loanId: string,
    collectFineNow: boolean,
    actorLabel = 'Circulation Desk'
  ): ActionFeedback => {
    const loan = state.loans.find((l) => l.id === loanId && l.status === 'active');
    if (!loan) {
      return { ok: false, message: 'Active loan record not found.' };
    }
    const resource = state.resources.find((r) => r.id === loan.resourceId);
    const patron = state.patrons.find((p) => p.id === loan.patronId);
    if (!resource || !patron) {
      return { ok: false, message: 'Associated patron or resource missing.' };
    }

    const now = new Date();
    const unpaidFine = getLoanUnpaidFineKes(loan, resource, now);
    const paidNow = collectFineNow ? unpaidFine : 0;

    setState((prev) => {
      const updatedLoans = prev.loans.map((l) =>
        l.id === loan.id
          ? {
              ...l,
              status: 'returned' as const,
              returnedAt: now.toISOString(),
              finePaidKes: l.finePaidKes + paidNow,
            }
          : l
      );

      const updatedPatrons = prev.patrons.map((p) =>
        p.id === patron.id
          ? { ...p, paidFinesKes: p.paidFinesKes + paidNow }
          : p
      );

      // Promote earliest waiting hold to ready if one exists
      let promotedHoldPatron = false;
      const updatedHolds = prev.holds.map((h) => {
        if (
          !promotedHoldPatron &&
          h.resourceId === resource.id &&
          h.status === 'waiting'
        ) {
          promotedHoldPatron = true;
          return { ...h, status: 'ready' as const };
        }
        return h;
      });

      const hasReadyOrWaitingHold = updatedHolds.some(
        (h) =>
          h.resourceId === resource.id &&
          (h.status === 'waiting' || h.status === 'ready')
      );

      const updatedResources = prev.resources.map((r) => {
        if (r.id !== resource.id) return r;
        const nextAvail = Math.min(r.totalCopies, r.availableCopies + 1);
        const nextStatus: ResourceStatus =
          r.status === 'At Bindery' || r.status === 'Lost'
            ? r.status
            : hasReadyOrWaitingHold
            ? 'Reserved'
            : nextAvail > 0
            ? 'Available'
            : 'Checked Out';
        return {
          ...r,
          availableCopies: nextAvail,
          status: nextStatus,
        };
      });

      return {
        ...prev,
        loans: updatedLoans,
        patrons: updatedPatrons,
        holds: updatedHolds,
        resources: updatedResources,
        logs: appendLog(
          prev.logs,
          'CHECKIN',
          `Checked in ${resource.accessionNumber} from ${patron.name}${
            unpaidFine > 0
              ? collectFineNow
                ? ` · Collected KES ${unpaidFine} overdue fine`
                : ` · KES ${unpaidFine} fine posted to patron balance`
              : ''
          }`,
          actorLabel
        ),
      };
    });

    return {
      ok: true,
      message:
        unpaidFine > 0
          ? collectFineNow
            ? `Returned "${resource.title}" and collected KES ${unpaidFine.toLocaleString()} fine.`
            : `Returned "${resource.title}". KES ${unpaidFine.toLocaleString()} unpaid fine remains on patron's account.`
          : `Returned "${resource.title}" on time with zero fines.`,
    };
  };

  const renewLoan = (loanId: string): ActionFeedback => {
    const loan = state.loans.find((l) => l.id === loanId);
    if (!loan) return { ok: false, message: 'Loan record not found.' };
    const patron = state.patrons.find((p) => p.id === loan.patronId);
    const resource = state.resources.find((r) => r.id === loan.resourceId);
    if (!patron || !resource) {
      return { ok: false, message: 'Patron or catalog item not found.' };
    }

    const validation = validateRenewalEligibility(
      loan,
      patron,
      resource,
      state.loans,
      state.resources,
      state.holds
    );

    if (!validation.allowed || !validation.newDueAtIso) {
      return {
        ok: false,
        message: validation.reason || 'Renewal is not permitted.',
      };
    }

    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              dueAt: validation.newDueAtIso!,
              renewCount: l.renewCount + 1,
            }
          : l
      ),
      logs: appendLog(
        prev.logs,
        'RENEWAL',
        `Renewed ${resource.accessionNumber} ("${resource.title}") for ${patron.name}`,
        patron.name
      ),
    }));

    return {
      ok: true,
      message: `Renewed "${resource.title}". New due date: ${new Date(
        validation.newDueAtIso
      ).toLocaleDateString('en-KE', { dateStyle: 'medium' })}.`,
    };
  };

  const placeHold = (patronId: string, resourceId: string): ActionFeedback => {
    const patron = state.patrons.find((p) => p.id === patronId);
    const resource = state.resources.find((r) => r.id === resourceId);
    if (!patron || !resource) {
      return { ok: false, message: 'Patron or catalog item not found.' };
    }

    if (
      resource.collectionType === 'reference' ||
      resource.collectionType === 'past_paper' ||
      resource.collectionType === 'repository'
    ) {
      return {
        ok: false,
        message:
          'Holds are only supported for borrowable Open-Shelf and Short Loan print books.',
      };
    }

    const alreadyHasHold = state.holds.some(
      (h) =>
        h.patronId === patronId &&
        h.resourceId === resourceId &&
        (h.status === 'waiting' || h.status === 'ready')
    );
    if (alreadyHasHold) {
      return {
        ok: false,
        message: 'You already have an active reservation hold for this title.',
      };
    }

    const alreadyBorrowed = state.loans.some(
      (l) =>
        l.patronId === patronId &&
        l.resourceId === resourceId &&
        l.status === 'active'
    );
    if (alreadyBorrowed) {
      return {
        ok: false,
        message: 'You already have this title currently checked out.',
      };
    }

    const hold: ReservationHold = {
      id: `hold-${Date.now()}`,
      resourceId,
      patronId,
      createdAt: new Date().toISOString(),
      status: resource.availableCopies > 0 ? 'ready' : 'waiting',
    };

    setState((prev) => ({
      ...prev,
      holds: [hold, ...prev.holds],
      resources: prev.resources.map((r) =>
        r.id === resourceId && r.status === 'Available' && r.availableCopies <= 1
          ? { ...r, status: 'Reserved' }
          : r
      ),
      logs: appendLog(
        prev.logs,
        'RESERVE',
        `Hold placed on ${resource.accessionNumber} ("${resource.title}") by ${patron.name}`,
        patron.name
      ),
    }));

    return {
      ok: true,
      message:
        hold.status === 'ready'
          ? `Copy reserved for pickup at Ground Floor Circulation Desk ("${resource.title}").`
          : `Added to reservation queue for "${resource.title}". You will be notified when returned.`,
    };
  };

  const cancelHold = (holdId: string): ActionFeedback => {
    const hold = state.holds.find((h) => h.id === holdId);
    if (!hold) return { ok: false, message: 'Hold not found.' };

    setState((prev) => {
      const updatedHolds = prev.holds.map((h) =>
        h.id === holdId ? { ...h, status: 'cancelled' as const } : h
      );
      const stillReserved = updatedHolds.some(
        (h) =>
          h.resourceId === hold.resourceId &&
          (h.status === 'waiting' || h.status === 'ready')
      );
      const updatedResources = prev.resources.map((r) => {
        if (r.id !== hold.resourceId) return r;
        if (!stillReserved && r.status === 'Reserved' && r.availableCopies > 0) {
          return { ...r, status: 'Available' as const };
        }
        return r;
      });
      return {
        ...prev,
        holds: updatedHolds,
        resources: updatedResources,
      };
    });

    return { ok: true, message: 'Reservation hold cancelled.' };
  };

  const settlePatronFines = (
    patronId: string,
    actorLabel = 'Ground Floor Circulation Desk'
  ): ActionFeedback => {
    const patron = state.patrons.find((p) => p.id === patronId);
    if (!patron) return { ok: false, message: 'Patron not found.' };

    const resourceMap = new Map(state.resources.map((r) => [r.id, r]));
    const now = new Date();
    let totalSettled = 0;

    const updatedLoans = state.loans.map((l) => {
      if (l.patronId !== patronId) return l;
      const unpaid = getLoanUnpaidFineKes(l, resourceMap.get(l.resourceId), now);
      if (unpaid <= 0) return l;
      totalSettled += unpaid;
      return {
        ...l,
        finePaidKes: l.finePaidKes + unpaid,
      };
    });

    if (totalSettled <= 0) {
      return {
        ok: false,
        message: `${patron.name} has no unpaid overdue fines.`,
      };
    }

    setState((prev) => ({
      ...prev,
      loans: updatedLoans,
      patrons: prev.patrons.map((p) =>
        p.id === patronId
          ? { ...p, paidFinesKes: p.paidFinesKes + totalSettled }
          : p
      ),
      logs: appendLog(
        prev.logs,
        'FINE_SETTLED',
        `Settled KES ${totalSettled.toLocaleString()} overdue fine for ${patron.name} (${patron.regNumber})`,
        actorLabel
      ),
    }));

    return {
      ok: true,
      message: `Settled KES ${totalSettled.toLocaleString()} in overdue fines for ${patron.name}.`,
    };
  };

  const addResource: LibraryContextValue['addResource'] = (newRes) => {
    const duplicate = state.resources.some(
      (r) =>
        r.accessionNumber.toLowerCase() === newRes.accessionNumber.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        message: `Accession number ${newRes.accessionNumber} already exists in the catalog.`,
      };
    }

    const created: LibraryResource = {
      ...newRes,
      id: `res-${Date.now()}`,
      availableCopies: newRes.status === 'At Bindery' || newRes.status === 'Lost' ? 0 : newRes.totalCopies,
      status: newRes.status || 'Available',
    };

    setState((prev) => ({
      ...prev,
      resources: [created, ...prev.resources],
      logs: appendLog(
        prev.logs,
        'CATALOG_EDIT',
        `Cataloged new resource ${created.accessionNumber}: "${created.title}"`,
        'Cataloging Office'
      ),
    }));

    return {
      ok: true,
      message: `Added "${created.title}" (${created.accessionNumber}) to the catalog.`,
    };
  };

  const updateResource: LibraryContextValue['updateResource'] = (
    resourceId,
    updates
  ) => {
    const target = state.resources.find((r) => r.id === resourceId);
    if (!target) return { ok: false, message: 'Resource not found.' };

    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => {
        if (r.id !== resourceId) return r;
        const total =
          updates.totalCopies !== undefined
            ? Math.max(1, updates.totalCopies)
            : r.totalCopies;
        let avail =
          updates.availableCopies !== undefined
            ? Math.min(total, Math.max(0, updates.availableCopies))
            : Math.min(total, r.availableCopies);
        const nextStatus = updates.status ?? r.status;
        if (nextStatus === 'At Bindery' || nextStatus === 'Lost') {
          avail = 0;
        }
        return {
          ...r,
          ...updates,
          totalCopies: total,
          availableCopies: avail,
          status: nextStatus,
        };
      }),
      logs: appendLog(
        prev.logs,
        'CATALOG_EDIT',
        `Updated inventory record ${target.accessionNumber} ("${target.title}")`,
        'Cataloging Office'
      ),
    }));

    return { ok: true, message: `Updated "${target.title}" inventory record.` };
  };

  const addThesis: LibraryContextValue['addThesis'] = (submission) => {
    const passesThresholds =
      submission.plagiarismScore <= 15 &&
      submission.aiScore <= 20 &&
      submission.apaStatus === 'Approved';

    const created: ThesisSubmission = {
      ...submission,
      id: `th-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      clearanceStatus: passesThresholds ? 'Under Review' : 'Action Required',
    };

    setState((prev) => ({
      ...prev,
      theses: [created, ...prev.theses],
      logs: appendLog(
        prev.logs,
        'CATALOG_EDIT',
        `Logged postgraduate thesis submission for ${created.studentName} (${created.regNumber})`,
        '3rd Floor Thesis Office'
      ),
    }));

    return {
      ok: true,
      message: `Recorded thesis submission for ${created.studentName}.`,
    };
  };

  const updateThesis: LibraryContextValue['updateThesis'] = (
    thesisId,
    updates
  ) => {
    setState((prev) => ({
      ...prev,
      theses: prev.theses.map((t) => {
        if (t.id !== thesisId) return t;
        const merged = { ...t, ...updates };
        if (merged.clearanceStatus !== 'Cleared') {
          const passes =
            merged.plagiarismScore <= 15 &&
            merged.aiScore <= 20 &&
            merged.apaStatus === 'Approved';
          merged.clearanceStatus = passes ? 'Under Review' : 'Action Required';
        }
        return merged;
      }),
    }));
    return { ok: true, message: 'Thesis compliance scores updated.' };
  };

  const approveThesisClearance = (thesisId: string): ActionFeedback => {
    const thesis = state.theses.find((t) => t.id === thesisId);
    if (!thesis) return { ok: false, message: 'Thesis record not found.' };

    if (thesis.plagiarismScore > 15) {
      return {
        ok: false,
        message: `Clearance blocked: Plagiarism similarity (${thesis.plagiarismScore}%) exceeds the 15% Chepkoilel University threshold.`,
      };
    }
    if (thesis.aiScore > 20) {
      return {
        ok: false,
        message: `Clearance blocked: AI detection score (${thesis.aiScore}%) exceeds the 20% institutional cap.`,
      };
    }
    if (thesis.apaStatus !== 'Approved') {
      return {
        ok: false,
        message:
          'Clearance blocked: APA formatting review must be Approved before issuing final clearance.',
      };
    }
    if (!thesis.hardboundDeposited) {
      return {
        ok: false,
        message:
          'Clearance blocked: Hardbound copy and PDF repository deposit must be verified first.',
      };
    }

    setState((prev) => ({
      ...prev,
      theses: prev.theses.map((t) =>
        t.id === thesisId
          ? {
              ...t,
              clearanceStatus: 'Cleared',
              clearedAt: new Date().toISOString(),
              clearanceNotes:
                'Cleared for Graduation & Institutional Repository archiving.',
            }
          : t
      ),
      logs: appendLog(
        prev.logs,
        'THESIS_CLEARED',
        `Issued Library Graduation Clearance to ${thesis.studentName} (${thesis.regNumber})`,
        'Chief University Librarian'
      ),
    }));

    return {
      ok: true,
      message: `Issued official library thesis clearance for ${thesis.studentName} (${thesis.regNumber}).`,
    };
  };

  const resetDemoData = () => {
    const fresh = buildInitialState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  return (
    <LibraryContext.Provider
      value={{
        ...state,
        activePatron,
        setRole,
        setActivePatronId,
        checkoutResource,
        checkinLoan,
        renewLoan,
        placeHold,
        cancelHold,
        settlePatronFines,
        addResource,
        updateResource,
        addThesis,
        updateThesis,
        approveThesisClearance,
        resetDemoData,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within LibraryProvider');
  }
  return ctx;
}
