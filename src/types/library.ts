export type UserRole = 'patron' | 'librarian';

export type PatronCategory =
  | 'undergraduate'
  | 'postgraduate'
  | 'teaching_admin'
  | 'non_teaching'
  | 'researcher';

export type CollectionType =
  | 'open_shelf'
  | 'short_loan'
  | 'reference'
  | 'past_paper'
  | 'repository';

export type SchoolName =
  | 'Agriculture'
  | 'Environmental Studies'
  | 'Science'
  | 'Education'
  | 'Engineering'
  | 'Economics & Business'
  | 'Natural Resources';

export type FloorLevel =
  | 'Ground Floor'
  | '1st Floor'
  | '2nd Floor'
  | '3rd Floor'
  | 'Digital / MyLOFT';

export type ResourceStatus =
  | 'Available'
  | 'Checked Out'
  | 'Reserved'
  | 'At Bindery'
  | 'Lost';

export interface LibraryResource {
  id: string;
  accessionNumber: string;
  barcode: string;
  callNumber: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  year: number;
  school: SchoolName;
  collectionType: CollectionType;
  floorLocation: FloorLevel;
  shelfBay: string;
  totalCopies: number;
  availableCopies: number;
  status: ResourceStatus;
  courseCode?: string;
  examPeriod?: string;
  repositoryUrl?: string;
  abstract: string;
}

export interface Patron {
  id: string;
  regNumber: string;
  name: string;
  email: string;
  category: PatronCategory;
  school: SchoolName | 'Central Administration';
  department: string;
  paidFinesKes: number;
}

export interface LoanRecord {
  id: string;
  resourceId: string;
  patronId: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt?: string;
  renewCount: number;
  finePaidKes: number;
  status: 'active' | 'returned';
}

export interface ReservationHold {
  id: string;
  resourceId: string;
  patronId: string;
  createdAt: string;
  status: 'waiting' | 'ready' | 'cancelled' | 'fulfilled';
}

export type ApaFormattingStatus = 'Approved' | 'Pending' | 'Revision Required';

export type ThesisClearanceStatus = 'Cleared' | 'Under Review' | 'Action Required';

export interface ThesisSubmission {
  id: string;
  studentName: string;
  regNumber: string;
  degreeProgram: string;
  school: SchoolName;
  title: string;
  supervisor: string;
  submittedAt: string;
  plagiarismScore: number;
  aiScore: number;
  apaStatus: ApaFormattingStatus;
  hardboundDeposited: boolean;
  clearanceStatus: ThesisClearanceStatus;
  clearanceNotes: string;
  clearedAt?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  action:
    | 'CHECKOUT'
    | 'CHECKIN'
    | 'RENEWAL'
    | 'RESERVE'
    | 'FINE_SETTLED'
    | 'CATALOG_EDIT'
    | 'THESIS_CLEARED';
  summary: string;
  actor: string;
}

export interface FloorZoneInfo {
  floor: Exclude<FloorLevel, 'Digital / MyLOFT'>;
  levelTag: string;
  headline: string;
  summary: string;
  seatingCapacity: number;
  accessibilityNote: string;
  zones: {
    name: string;
    detail: string;
    highlight?: boolean;
  }[];
  collectionsHosted: CollectionType[];
}
