import { parseLoanStatus, parseMemberTier, type Book, type Database, type Loan, type Member } from './types.js';

type Row = Record<string, unknown>;

function row(value: unknown, what: string): Row {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Invalid database: ${what} must be an object`);
  }
  return value as Row;
}

function rows(value: unknown, what: string): Row[] {
  if (!Array.isArray(value)) throw new Error(`Invalid database: ${what} must be an array`);
  return value.map((item) => row(item, what));
}

function text(o: Row, key: string, what: string): string {
  const value = o[key];
  if (typeof value !== 'string' || value === '') {
    throw new Error(`Invalid database: ${what}.${key} must be a non-empty string`);
  }
  return value;
}

/**
 * Validates the JSON read from disk. Unknown enum values throw instead of
 * being coerced to a default: see parseLoanStatus.
 */
export function parseDatabase(raw: unknown): Database {
  const root = row(raw, 'database');
  return {
    books: rows(root.books, 'books').map(
      (o): Book => ({
        id: text(o, 'id', 'book'),
        title: text(o, 'title', 'book'),
        author: text(o, 'author', 'book'),
        status: parseLoanStatus(o.status),
      }),
    ),
    members: rows(root.members, 'members').map(
      (o): Member => ({
        id: text(o, 'id', 'member'),
        name: text(o, 'name', 'member'),
        // Files written before tiers existed have no tier. Missing means basic;
        // a tier we do not recognise still throws.
        tier: o.tier === undefined ? 'basic' : parseMemberTier(o.tier),
      }),
    ),
    loans: rows(root.loans, 'loans').map(
      (o): Loan => ({
        bookId: text(o, 'bookId', 'loan'),
        memberId: text(o, 'memberId', 'loan'),
        lentAt: text(o, 'lentAt', 'loan'),
        dueAt: text(o, 'dueAt', 'loan'),
        ...(o.overdueSince === undefined
          ? {}
          : { overdueSince: text(o, 'overdueSince', 'loan') }),
      }),
    ),
  };
}
