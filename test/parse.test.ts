import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDatabase } from '../src/parse.js';

const v1 = {
  books: [{ id: 'b1', title: 'Refactoring', author: 'Fowler', status: 'on_loan' }],
  members: [{ id: 'm1', name: 'Wen' }],
  loans: [{ bookId: 'b1', memberId: 'm1', lentAt: '2026-10-01', dueAt: '2026-10-15' }],
};

test('a file without a version is read as version 1 and upgraded', () => {
  const db = parseDatabase(v1);
  assert.equal(db.version, 2);
  assert.equal(db.loans[0].lentAt, '2026-10-01T00:00:00.000Z');
  assert.equal(db.loans[0].dueAt, '2026-10-15T23:59:59.999Z');
});

test('a version 2 file is read as it is', () => {
  const v2 = parseDatabase({
    version: 2,
    books: [],
    members: [],
    loans: [{ bookId: 'b1', memberId: 'm1', lentAt: '2026-10-01T08:30:00.000Z', dueAt: '2026-10-15T08:30:00.000Z' }],
  });
  assert.equal(v2.loans[0].dueAt, '2026-10-15T08:30:00.000Z');
});

test('a bare date in a version 2 file is rejected', () => {
  assert.throws(
    () => parseDatabase({ ...v1, version: 2 }),
    /loan.lentAt must be an ISO 8601 timestamp/,
  );
});

test('a version from the future is rejected', () => {
  assert.throws(() => parseDatabase({ ...v1, version: 3 }), /Unsupported database version 3/);
});

test('migrating does not make unknown values acceptable', () => {
  const bad = { ...v1, books: [{ ...v1.books[0], status: 'reserved' }] };
  assert.throws(() => parseDatabase(bad), /Unknown loan status: "reserved"/);
});
