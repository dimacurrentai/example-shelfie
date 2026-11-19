/**
 * Where a copy of a book is in its life on the shelf; stored in the data file.
 * `reserved` was proposed and rejected, see docs/decisions.md (2026-10-15).
 */
export const LOAN_STATUSES = ['available', 'on_loan', 'overdue', 'lost'] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export function isLoanStatus(value: unknown): value is LoanStatus {
  return typeof value === 'string' && (LOAN_STATUSES as readonly string[]).includes(value);
}

/** Throws on anything that is not a known status; there is deliberately no default. */
export function parseLoanStatus(value: unknown): LoanStatus {
  if (!isLoanStatus(value)) {
    throw new Error(
      `Unknown loan status: ${JSON.stringify(value)} (expected one of ${LOAN_STATUSES.join(', ')})`,
    );
  }
  return value;
}

export const MEMBER_TIERS = ['basic', 'plus'] as const;
export type MemberTier = (typeof MEMBER_TIERS)[number];

export function isMemberTier(value: unknown): value is MemberTier {
  return typeof value === 'string' && (MEMBER_TIERS as readonly string[]).includes(value);
}

export function parseMemberTier(value: unknown): MemberTier {
  if (!isMemberTier(value)) {
    throw new Error(
      `Unknown member tier: ${JSON.stringify(value)} (expected one of ${MEMBER_TIERS.join(', ')})`,
    );
  }
  return value;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  status: LoanStatus;
}

export interface Member {
  id: string;
  name: string;
  tier: MemberTier;
}

export interface Loan {
  bookId: string;
  memberId: string;
  lentAt: string; // ISO 8601 instant in UTC
  dueAt: string; // ISO 8601 instant in UTC; the loan is overdue once now is past it
  /** Set by sweepOverdue the first time a loan is found past its due date. */
  overdueSince?: string;
}

/** Version of the on-disk format. Bump it and add a migration in parse.ts when the shape changes. */
export const DATABASE_VERSION = 2;

export interface Database {
  version: typeof DATABASE_VERSION;
  books: Book[];
  members: Member[];
  loans: Loan[];
}

export const emptyDatabase = (): Database => ({
  version: DATABASE_VERSION,
  books: [],
  members: [],
  loans: [],
});
