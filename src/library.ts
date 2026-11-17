import type { Book, Database, Loan, Member, MemberTier } from './types.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Loan period per member tier, in days. */
export const LOAN_PERIOD_DAYS: Record<MemberTier, number> = {
  basic: 14,
  plus: 28,
};

function findBook(db: Database, id: string): Book {
  const book = db.books.find((b) => b.id === id);
  if (!book) throw new Error(`No such book: ${id}`);
  return book;
}

function findMember(db: Database, id: string): Member {
  const member = db.members.find((m) => m.id === id);
  if (!member) throw new Error(`No such member: ${id}`);
  return member;
}

export function addBook(db: Database, input: { id: string; title: string; author: string }): Book {
  if (input.title.trim() === '') throw new Error('A book needs a title');
  if (db.books.some((b) => b.id === input.id)) throw new Error(`Book ${input.id} already exists`);
  const book: Book = { ...input, status: 'available' };
  db.books.push(book);
  return book;
}

export function addMember(
  db: Database,
  input: { id: string; name: string; tier?: MemberTier },
): Member {
  if (db.members.some((m) => m.id === input.id)) throw new Error(`Member ${input.id} already exists`);
  const member: Member = { id: input.id, name: input.name, tier: input.tier ?? 'basic' };
  db.members.push(member);
  return member;
}

export function lend(db: Database, bookId: string, memberId: string, now: Date): Loan {
  const book = findBook(db, bookId);
  const member = findMember(db, memberId);
  if (book.status !== 'available') {
    throw new Error(`${book.title} is not available (${book.status})`);
  }
  const dueAt = new Date(now.getTime() + LOAN_PERIOD_DAYS[member.tier] * DAY_MS);
  const loan: Loan = {
    bookId,
    memberId,
    lentAt: now.toISOString(),
    dueAt: dueAt.toISOString(),
  };
  db.loans.push(loan);
  book.status = 'on_loan';
  return loan;
}

export function giveBack(db: Database, bookId: string): Loan {
  const book = findBook(db, bookId);
  const index = db.loans.findIndex((l) => l.bookId === bookId);
  if (index === -1) throw new Error(`${book.title} is not on loan`);
  const [loan] = db.loans.splice(index, 1);
  book.status = 'available';
  return loan;
}

/**
 * Moves every on_loan book that is past its due date to overdue and records
 * the instant it became overdue. Safe to run repeatedly. Returns the loans it
 * changed.
 */
export function sweepOverdue(db: Database, now: Date): Loan[] {
  const changed: Loan[] = [];
  for (const loan of db.loans) {
    const book = findBook(db, loan.bookId);
    if (book.status === 'on_loan' && Date.parse(loan.dueAt) < now.getTime()) {
      book.status = 'overdue';
      loan.overdueSince = loan.dueAt;
      changed.push(loan);
    }
  }
  return changed;
}

/** Loans whose book is currently stored as overdue. Run sweepOverdue first. */
export function findOverdue(db: Database): Loan[] {
  return db.loans.filter((loan) => findBook(db, loan.bookId).status === 'overdue');
}

/**
 * Marks a book that is out as lost. The loan stays, so we still know who had
 * it last. Returning the book (it turned up) makes it available again.
 */
export function markLost(db: Database, bookId: string): Book {
  const book = findBook(db, bookId);
  if (book.status !== 'on_loan' && book.status !== 'overdue') {
    throw new Error(`${book.title} is ${book.status}, only a book that is out can be lost`);
  }
  book.status = 'lost';
  return book;
}
