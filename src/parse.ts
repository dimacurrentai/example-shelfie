import {
  DATABASE_VERSION,
  parseLoanStatus,
  parseMemberTier,
  type Book,
  type Database,
  type Loan,
  type Member,
} from './types.js';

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

function instant(o: Row, key: string, what: string): string {
  const value = text(o, key, what);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`Invalid database: ${what}.${key} must be an ISO 8601 timestamp`);
  }
  return value;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Pins a version 1 bare date to a UTC time of day; anything else is left for validation to reject. */
function pin(value: unknown, time: string): unknown {
  return typeof value === 'string' && DATE_ONLY.test(value) ? `${value}T${time}Z` : value;
}

/**
 * Version 1 (no version field) stored bare local dates. Version 2 stores UTC
 * instants. A loan was lent at the start of its date and is due at the end of
 * its due date, so nothing becomes overdue earlier than it did before.
 */
function migrateV1(root: Row): Row {
  const loans = rows(root.loans, 'loans').map((loan) => ({
    ...loan,
    lentAt: pin(loan.lentAt, '00:00:00.000'),
    dueAt: pin(loan.dueAt, '23:59:59.999'),
    ...(loan.overdueSince === undefined
      ? {}
      : { overdueSince: pin(loan.overdueSince, '00:00:00.000') }),
  }));
  return { ...root, version: DATABASE_VERSION, loans };
}

/**
 * Validates the JSON read from disk and upgrades old versions. Unknown enum
 * values and unknown versions throw instead of being coerced or guessed:
 * see parseLoanStatus and docs/decisions.md.
 */
export function parseDatabase(raw: unknown): Database {
  let root = row(raw, 'database');
  const version = root.version ?? 1;
  if (version === 1) {
    root = migrateV1(root);
  } else if (version !== DATABASE_VERSION) {
    throw new Error(
      `Unsupported database version ${JSON.stringify(version)}; this shelfie reads versions 1 and ${DATABASE_VERSION}`,
    );
  }
  return {
    version: DATABASE_VERSION,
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
        lentAt: instant(o, 'lentAt', 'loan'),
        dueAt: instant(o, 'dueAt', 'loan'),
        ...(o.overdueSince === undefined
          ? {}
          : { overdueSince: instant(o, 'overdueSince', 'loan') }),
      }),
    ),
  };
}
