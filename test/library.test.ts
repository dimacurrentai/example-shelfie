import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addBook,
  addMember,
  findOverdue,
  giveBack,
  lend,
  markLost,
  sweepOverdue,
} from '../src/library.js';
import { emptyDatabase } from '../src/types.js';

const T0 = new Date('2026-09-10T12:00:00Z');
const after = (days: number) => new Date(T0.getTime() + days * 86_400_000);

function shelf() {
  const db = emptyDatabase();
  addBook(db, { id: 'b1', title: 'The Pragmatic Programmer', author: 'Hunt & Thomas' });
  addMember(db, { id: 'm1', name: 'Wen' });
  return db;
}

test('lend marks the book on_loan with a 14 day due date', () => {
  const db = shelf();
  const loan = lend(db, 'b1', 'm1', T0);
  assert.equal(db.books[0].status, 'on_loan');
  assert.equal(loan.lentAt, '2026-09-10T12:00:00.000Z');
  assert.equal(loan.dueAt, '2026-09-24T12:00:00.000Z');
});

test('plus members get 28 days, members are basic by default', () => {
  const db = shelf();
  addMember(db, { id: 'm2', name: 'Aisha', tier: 'plus' });
  assert.equal(db.members[0].tier, 'basic');
  assert.equal(lend(db, 'b1', 'm2', T0).dueAt, '2026-10-08T12:00:00.000Z');
});

test('lend refuses a book that is already on loan', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', T0);
  assert.throws(() => lend(db, 'b1', 'm1', after(1)), /not available/);
});

test('giveBack makes the book available and removes the loan', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', T0);
  giveBack(db, 'b1');
  assert.equal(db.books[0].status, 'available');
  assert.equal(db.loans.length, 0);
});

test('giveBack throws for a book that is not on loan', () => {
  assert.throws(() => giveBack(shelf(), 'b1'), /not on loan/);
});

test('sweepOverdue stores the status and the instant it began, once', () => {
  const db = shelf();
  const loan = lend(db, 'b1', 'm1', T0);
  assert.equal(sweepOverdue(db, after(14)).length, 0);
  assert.equal(findOverdue(db).length, 0);
  assert.equal(sweepOverdue(db, after(15)).length, 1);
  assert.equal(db.books[0].status, 'overdue');
  assert.equal(loan.overdueSince, loan.dueAt);
  assert.equal(sweepOverdue(db, after(20)).length, 0);
  assert.equal(findOverdue(db).length, 1);
});

test('an overdue book is not available, and returning it makes it available again', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', T0);
  sweepOverdue(db, after(15));
  assert.throws(() => lend(db, 'b1', 'm1', after(15)), /not available \(overdue\)/);
  giveBack(db, 'b1');
  assert.equal(db.books[0].status, 'available');
  assert.equal(findOverdue(db).length, 0);
});

test('a book needs a title', () => {
  assert.throws(() => addBook(emptyDatabase(), { id: 'b9', title: '  ', author: 'x' }), /needs a title/);
});

test('duplicate ids are rejected', () => {
  const db = shelf();
  assert.throws(() => addBook(db, { id: 'b1', title: 'x', author: 'y' }), /already exists/);
  assert.throws(() => addMember(db, { id: 'm1', name: 'x' }), /already exists/);
});

test('a lost book keeps its loan, is skipped by the sweep and cannot be lent', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', T0);
  sweepOverdue(db, after(15));
  markLost(db, 'b1');
  assert.equal(db.books[0].status, 'lost');
  assert.equal(db.loans.length, 1);
  assert.equal(findOverdue(db).length, 0);
  assert.equal(sweepOverdue(db, after(40)).length, 0);
  assert.throws(() => lend(db, 'b1', 'm1', after(40)), /not available \(lost\)/);
});

test('a lost book that turns up can be returned', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', T0);
  markLost(db, 'b1');
  giveBack(db, 'b1');
  assert.equal(db.books[0].status, 'available');
  assert.equal(db.loans.length, 0);
});

test('only a book that is out can be lost', () => {
  assert.throws(() => markLost(shelf(), 'b1'), /only a book that is out can be lost/);
});
