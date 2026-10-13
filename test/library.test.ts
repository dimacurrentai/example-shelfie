import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addBook,
  addDays,
  addMember,
  findOverdue,
  giveBack,
  lend,
  sweepOverdue,
} from '../src/library.js';
import { emptyDatabase } from '../src/types.js';

function shelf() {
  const db = emptyDatabase();
  addBook(db, { id: 'b1', title: 'The Pragmatic Programmer', author: 'Hunt & Thomas' });
  addMember(db, { id: 'm1', name: 'Wen' });
  return db;
}

test('lend marks the book on_loan with a 14 day due date', () => {
  const db = shelf();
  const loan = lend(db, 'b1', 'm1', '2026-09-10');
  assert.equal(db.books[0].status, 'on_loan');
  assert.equal(loan.lentAt, '2026-09-10');
  assert.equal(loan.dueAt, '2026-09-24');
});

test('lend refuses a book that is already on loan', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', '2026-09-10');
  assert.throws(() => lend(db, 'b1', 'm1', '2026-09-11'), /not available/);
});

test('giveBack makes the book available and removes the loan', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', '2026-09-10');
  giveBack(db, 'b1');
  assert.equal(db.books[0].status, 'available');
  assert.equal(db.loans.length, 0);
});

test('giveBack throws for a book that is not on loan', () => {
  assert.throws(() => giveBack(shelf(), 'b1'), /not on loan/);
});

test('sweepOverdue stores the status and the day it began, once', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', '2026-09-10');
  assert.equal(sweepOverdue(db, '2026-09-24').length, 0);
  assert.equal(findOverdue(db).length, 0);
  assert.equal(sweepOverdue(db, '2026-09-26').length, 1);
  assert.equal(db.books[0].status, 'overdue');
  assert.equal(db.loans[0].overdueSince, '2026-09-25');
  assert.equal(sweepOverdue(db, '2026-09-30').length, 0);
  assert.equal(db.loans[0].overdueSince, '2026-09-25');
  assert.equal(findOverdue(db).length, 1);
});

test('an overdue book is not available, and returning it makes it available again', () => {
  const db = shelf();
  lend(db, 'b1', 'm1', '2026-09-10');
  sweepOverdue(db, '2026-09-26');
  assert.throws(() => lend(db, 'b1', 'm1', '2026-09-26'), /not available \(overdue\)/);
  giveBack(db, 'b1');
  assert.equal(db.books[0].status, 'available');
  assert.equal(findOverdue(db).length, 0);
});

test('addDays crosses month boundaries', () => {
  assert.equal(addDays('2026-09-25', 14), '2026-10-09');
});

test('duplicate ids are rejected', () => {
  const db = shelf();
  assert.throws(() => addBook(db, { id: 'b1', title: 'x', author: 'y' }), /already exists/);
  assert.throws(() => addMember(db, { id: 'm1', name: 'x' }), /already exists/);
});

test('plus members get 28 days', () => {
  const db = shelf();
  addMember(db, { id: 'm2', name: 'Aisha', tier: 'plus' });
  assert.equal(lend(db, 'b1', 'm2', '2026-09-10').dueAt, '2026-10-08');
});

test('members are basic unless told otherwise', () => {
  assert.equal(shelf().members[0].tier, 'basic');
});
