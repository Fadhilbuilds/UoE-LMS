import {
  CollectionType,
  LibraryResource,
  LoanRecord,
  Patron,
  PatronCategory,
  ReservationHold,
} from '../types/library';

export interface BorrowingRule {
  category: PatronCategory;
  label: string;
  shortLabel: string;
  maxBooks: number;
  openShelfDays: number;
  shortLoanHours: number;
}

export const BORROWING_RULES: Record<PatronCategory, BorrowingRule> = {
  undergraduate: {
    category: 'undergraduate',
    label: 'Undergraduate Student',
    shortLabel: 'Undergraduate',
    maxBooks: 4,
    openShelfDays: 14,
    shortLoanHours: 24,
  },
  postgraduate: {
    category: 'postgraduate',
    label: 'Postgraduate Student',
    shortLabel: 'Postgraduate',
    maxBooks: 6,
    openShelfDays: 28,
    shortLoanHours: 24,
  },
  teaching_admin: {
    category: 'teaching_admin',
    label: 'Teaching Staff & Senior Admin',
    shortLabel: 'Teaching & Admin',
    maxBooks: 6,
    openShelfDays: 28,
    shortLoanHours: 24,
  },
  non_teaching: {
    category: 'non_teaching',
    label: 'Non-Teaching Staff',
    shortLabel: 'Non-Teaching',
    maxBooks: 4,
    openShelfDays: 14,
    shortLoanHours: 24,
  },
  researcher: {
    category: 'researcher',
    label: 'Researcher',
    shortLabel: 'Researcher',
    maxBooks: 6,
    openShelfDays: 14,
    shortLoanHours: 24,
  },
};

export const COLLECTION_LABELS: Record<CollectionType, string> = {
  open_shelf: 'Open-Shelf Collection',
  short_loan: 'Short Loan Collection',
  reference: 'Reference Collection',
  past_paper: 'Past Examination Papers',
  repository: 'Institutional Repository & E-Resources',
};

export const COLLECTION_SHORT_LABELS: Record<CollectionType, string> = {
  open_shelf: 'Open-Shelf',
  short_loan: 'Short Loan (24h)',
  reference: 'Reference (Ref.)',
  past_paper: 'Past Papers',
  repository: 'Repository / E-Resource',
};

export const FINE_RATES_KES = {
  open_shelf_per_day: 20,
  short_loan_per_hour: 50,
};

export function calculateAccruedFineKes(
  dueAtIso: string,
  collectionType: CollectionType,
  referenceDate: Date = new Date()
): number {
  const dueMs = new Date(dueAtIso).getTime();
  const refMs = referenceDate.getTime();
  if (Number.isNaN(dueMs) || refMs <= dueMs) {
    return 0;
  }

  const diffMs = refMs - dueMs;
  if (collectionType === 'short_loan') {
    const hoursOverdue = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
    return hoursOverdue * FINE_RATES_KES.short_loan_per_hour;
  }

  const daysOverdue = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  return daysOverdue * FINE_RATES_KES.open_shelf_per_day;
}

export function getLoanUnpaidFineKes(
  loan: LoanRecord,
  resource: LibraryResource | undefined,
  now: Date = new Date()
): number {
  if (!resource) return 0;
  const endDate =
    loan.status === 'returned' && loan.returnedAt
      ? new Date(loan.returnedAt)
      : now;
  const accrued = calculateAccruedFineKes(
    loan.dueAt,
    resource.collectionType,
    endDate
  );
  return Math.max(0, accrued - loan.finePaidKes);
}

export function getPatronStanding(
  patron: Patron,
  loans: LoanRecord[],
  resources: LibraryResource[],
  now: Date = new Date()
) {
  const rule = BORROWING_RULES[patron.category];
  const resourceMap = new Map(resources.map((r) => [r.id, r]));

  const patronLoans = loans.filter((l) => l.patronId === patron.id);
  const activeLoans = patronLoans.filter((l) => l.status === 'active');

  const overdueLoans = activeLoans.filter(
    (l) => new Date(l.dueAt).getTime() < now.getTime()
  );

  const unpaidFinesKes = patronLoans.reduce((sum, loan) => {
    return sum + getLoanUnpaidFineKes(loan, resourceMap.get(loan.resourceId), now);
  }, 0);

  return {
    rule,
    activeCount: activeLoans.length,
    remainingQuota: Math.max(0, rule.maxBooks - activeLoans.length),
    isAtLimit: activeLoans.length >= rule.maxBooks,
    overdueCount: overdueLoans.length,
    unpaidFinesKes,
    isBlocked:
      activeLoans.length >= rule.maxBooks ||
      overdueLoans.length > 0 ||
      unpaidFinesKes > 0,
  };
}

export function computeDueDateIso(
  category: PatronCategory,
  collectionType: CollectionType,
  fromDate: Date = new Date()
): string {
  const rule = BORROWING_RULES[category];
  const due = new Date(fromDate.getTime());
  if (collectionType === 'short_loan') {
    due.setHours(due.getHours() + rule.shortLoanHours);
  } else {
    due.setDate(due.getDate() + rule.openShelfDays);
  }
  return due.toISOString();
}

export interface CheckoutValidationResult {
  allowed: boolean;
  reason?: string;
  dueAtIso?: string;
  ruleSummary: string;
}

export function validateCheckoutEligibility(
  patron: Patron,
  resource: LibraryResource,
  loans: LoanRecord[],
  resources: LibraryResource[],
  holds: ReservationHold[],
  now: Date = new Date()
): CheckoutValidationResult {
  const standing = getPatronStanding(patron, loans, resources, now);
  const ruleSummary = `${standing.rule.label}: max ${standing.rule.maxBooks} books · ${
    resource.collectionType === 'short_loan'
      ? `${standing.rule.shortLoanHours}-hour Short Loan (KES 50/hr overdue)`
      : `${standing.rule.openShelfDays}-day Open-Shelf loan (KES 20/day overdue)`
  }`;

  if (
    resource.collectionType === 'reference' ||
    resource.callNumber.trim().toLowerCase().startsWith('ref.')
  ) {
    return {
      allowed: false,
      reason:
        'Checkout blocked: Reference Collection ("Ref.") on the 1st Floor is strictly for in-library consultation only.',
      ruleSummary,
    };
  }

  if (
    resource.collectionType === 'past_paper' ||
    resource.collectionType === 'repository'
  ) {
    return {
      allowed: false,
      reason:
        'Checkout blocked: Past Examination Papers and Institutional Repository items are accessed digitally or consulted in the 2nd Floor archive.',
      ruleSummary,
    };
  }

  if (resource.status === 'At Bindery') {
    return {
      allowed: false,
      reason:
        'Checkout blocked: This volume is currently at the 3rd Floor Bindery for repair.',
      ruleSummary,
    };
  }

  if (resource.status === 'Lost') {
    return {
      allowed: false,
      reason:
        'Checkout blocked: This catalog item is marked Lost in inventory.',
      ruleSummary,
    };
  }

  if (resource.availableCopies <= 0 || resource.status === 'Checked Out') {
    return {
      allowed: false,
      reason:
        'No physical copies are currently available on the shelf. Place a reservation hold instead.',
      ruleSummary,
    };
  }

  const alreadyBorrowed = loans.some(
    (l) =>
      l.patronId === patron.id &&
      l.resourceId === resource.id &&
      l.status === 'active'
  );
  if (alreadyBorrowed) {
    return {
      allowed: false,
      reason:
        'Checkout blocked: Patron already has an active loan for this title.',
      ruleSummary,
    };
  }

  const activeHoldsForResource = holds.filter(
    (h) =>
      h.resourceId === resource.id &&
      (h.status === 'waiting' || h.status === 'ready')
  );
  if (
    resource.availableCopies <= activeHoldsForResource.length &&
    activeHoldsForResource[0]?.patronId !== patron.id
  ) {
    return {
      allowed: false,
      reason:
        'Checkout blocked: Available copy is held on reserve for an earlier patron in the hold queue.',
      ruleSummary,
    };
  }

  if (standing.overdueCount > 0 || standing.unpaidFinesKes > 0) {
    return {
      allowed: false,
      reason: `Checkout blocked: Account has ${standing.overdueCount} overdue item(s) and KES ${standing.unpaidFinesKes.toLocaleString()} in unpaid fines. Return overdue items and clear fines first.`,
      ruleSummary,
    };
  }

  if (standing.isAtLimit) {
    return {
      allowed: false,
      reason: `Borrowing limit reached: ${standing.activeCount}/${standing.rule.maxBooks} active loans for ${standing.rule.label}.`,
      ruleSummary,
    };
  }

  return {
    allowed: true,
    dueAtIso: computeDueDateIso(patron.category, resource.collectionType, now),
    ruleSummary,
  };
}

export interface RenewalValidationResult {
  allowed: boolean;
  reason?: string;
  newDueAtIso?: string;
}

export function validateRenewalEligibility(
  loan: LoanRecord,
  patron: Patron,
  resource: LibraryResource,
  loans: LoanRecord[],
  resources: LibraryResource[],
  holds: ReservationHold[],
  now: Date = new Date()
): RenewalValidationResult {
  if (loan.status !== 'active') {
    return { allowed: false, reason: 'Only active loans can be renewed.' };
  }

  if (resource.collectionType === 'short_loan') {
    return {
      allowed: false,
      reason:
        'Short Loan textbooks (24-hour circulation) cannot be renewed online.',
    };
  }

  if (new Date(loan.dueAt).getTime() < now.getTime()) {
    return {
      allowed: false,
      reason:
        'Overdue items cannot be renewed online. Return the book and settle accrued KES fines at the Ground Floor Circulation Desk.',
    };
  }

  const standing = getPatronStanding(patron, loans, resources, now);
  if (standing.overdueCount > 0 || standing.unpaidFinesKes > 0) {
    return {
      allowed: false,
      reason:
        'Renewal blocked: Clear other overdue items or unpaid KES fines on your account first.',
    };
  }

  if (loan.renewCount >= 2) {
    return {
      allowed: false,
      reason: 'Maximum of 2 online renewals reached for this loan.',
    };
  }

  const hasCompetingHold = holds.some(
    (h) =>
      h.resourceId === resource.id &&
      h.patronId !== patron.id &&
      (h.status === 'waiting' || h.status === 'ready')
  );
  if (hasCompetingHold) {
    return {
      allowed: false,
      reason:
        'Renewal blocked: Another patron has an active reservation hold on this book.',
    };
  }

  const currentDue = new Date(loan.dueAt);
  const baseDate = currentDue.getTime() > now.getTime() ? currentDue : now;
  const newDueAtIso = computeDueDateIso(
    patron.category,
    resource.collectionType,
    baseDate
  );

  return {
    allowed: true,
    newDueAtIso,
  };
}

export function formatTimeRemaining(
  dueAtIso: string,
  collectionType: CollectionType,
  now: Date = new Date()
): { text: string; isOverdue: boolean; isDueSoon: boolean } {
  const diffMs = new Date(dueAtIso).getTime() - now.getTime();
  if (diffMs < 0) {
    const absMs = Math.abs(diffMs);
    if (collectionType === 'short_loan') {
      const hrs = Math.max(1, Math.ceil(absMs / (1000 * 60 * 60)));
      return {
        text: `Overdue by ${hrs} ${hrs === 1 ? 'hour' : 'hours'}`,
        isOverdue: true,
        isDueSoon: false,
      };
    }
    const days = Math.max(1, Math.ceil(absMs / (1000 * 60 * 60 * 24)));
    return {
      text: `Overdue by ${days} ${days === 1 ? 'day' : 'days'}`,
      isOverdue: true,
      isDueSoon: false,
    };
  }

  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  if (hoursLeft < 48) {
    return {
      text:
        hoursLeft <= 1
          ? 'Due in under 1 hour'
          : `Due in ${hoursLeft} hours`,
      isOverdue: false,
      isDueSoon: true,
    };
  }
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return {
    text: `Due in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`,
    isOverdue: false,
    isDueSoon: daysLeft <= 3,
  };
}

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}
