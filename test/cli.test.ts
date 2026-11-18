import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../src/cli.js';
import { MemoryStore } from '../src/memoryStore.js';

function shelf() {
  const store = new MemoryStore();
  const out: string[] = [];
  const err: string[] = [];
  const call = (argv: string[], now = new Date('2026-09-10T12:00:00Z')): number => {
    out.length = 0;
    err.length = 0;
    return run(argv, { store, now, out: (l) => out.push(l), err: (l) => err.push(l) });
  };
  return { call, out, err };
}

test('add, lend, list and return', () => {
  const s = shelf();
  assert.equal(s.call(['add-book', 'b1', 'The Pragmatic Programmer', 'Hunt & Thomas']), 0);
  assert.equal(s.call(['add-member', 'm1', 'Jonas']), 0);
  assert.equal(s.call(['lend', 'b1', 'm1']), 0);
  assert.match(s.out[0], /due 2026-09-24/);
  s.call(['list']);
  assert.equal(s.out[0], 'b1\ton_loan\tThe Pragmatic Programmer\tm1, due 2026-09-24');
  assert.equal(s.call(['return', 'b1']), 0);
  s.call(['list']);
  assert.equal(s.out[0], 'b1\tavailable\tThe Pragmatic Programmer');
});

test('overdue lists loans past their due date', () => {
  const s = shelf();
  s.call(['add-book', 'b1', 'Refactoring', 'Fowler']);
  s.call(['add-member', 'm1', 'Wen']);
  s.call(['lend', 'b1', 'm1']);
  s.call(['overdue'], new Date('2026-09-24T12:00:00Z'));
  assert.deepEqual(s.out, []);
  s.call(['overdue'], new Date('2026-09-25T12:00:00Z'));
  assert.equal(s.out.length, 1);
  assert.match(s.out[0], /^b1\tm1\tdue 2026-09-24/);
});

test('errors exit with 1 and a message', () => {
  const s = shelf();
  assert.equal(s.call(['lend', 'nope', 'm1']), 1);
  assert.match(s.err[0], /No such book: nope/);
});

test('add-member --tier plus lends for 28 days', () => {
  const s = shelf();
  s.call(['add-book', 'b1', 'Designing Data-Intensive Applications', 'Kleppmann']);
  assert.equal(s.call(['add-member', 'm1', 'Aisha', '--tier', 'plus']), 0);
  s.call(['lend', 'b1', 'm1']);
  assert.match(s.out[0], /due 2026-10-08/);
});

test('an unknown command prints usage and exits 2', () => {
  const s = shelf();
  assert.equal(s.call(['frobnicate']), 2);
  assert.match(s.err[0], /^usage: shelfie/);
});

test('an unknown tier is rejected', () => {
  const s = shelf();
  assert.equal(s.call(['add-member', 'm9', 'Nobody', '--tier', 'gold']), 1);
  assert.match(s.err[0], /Unknown member tier: "gold"/);
});

test('lending to a member that does not exist fails', () => {
  const s = shelf();
  s.call(['add-book', 'b1', 'Refactoring', 'Fowler']);
  assert.equal(s.call(['lend', 'b1', 'ghost']), 1);
  assert.match(s.err[0], /No such member: ghost/);
});

test('overdue stores the status that list then shows', () => {
  const s = shelf();
  s.call(['add-book', 'b1', 'Refactoring', 'Fowler']);
  s.call(['add-member', 'm1', 'Wen']);
  s.call(['lend', 'b1', 'm1']);
  s.call(['overdue'], new Date('2026-09-26T12:00:00Z'));
  assert.match(s.out[0], /overdue since 2026-09-24$/);
  s.call(['list']);
  assert.equal(s.out[0], 'b1\toverdue\tRefactoring\tm1, due 2026-09-24');
});

test('lost marks a book, overdue then ignores it', () => {
  const s = shelf();
  s.call(['add-book', 'b1', 'Refactoring', 'Fowler']);
  s.call(['add-member', 'm1', 'Wen']);
  s.call(['lend', 'b1', 'm1']);
  assert.equal(s.call(['lost', 'b1']), 0);
  s.call(['overdue'], new Date('2026-10-30T12:00:00Z'));
  assert.deepEqual(s.out, []);
  s.call(['list']);
  assert.match(s.out[0], /^b1\tlost\tRefactoring\tm1, due 2026-09-24$/);
  assert.equal(s.call(['lost', 'b1']), 1);
  assert.match(s.err[0], /only a book that is out can be lost/);
});
