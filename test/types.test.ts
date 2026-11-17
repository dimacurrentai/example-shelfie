import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOAN_STATUSES, MEMBER_TIERS, parseLoanStatus, parseMemberTier } from '../src/types.js';

test('parseLoanStatus accepts every listed status', () => {
  for (const status of LOAN_STATUSES) assert.equal(parseLoanStatus(status), status);
});

test('parseLoanStatus throws on unknown values', () => {
  assert.throws(() => parseLoanStatus('borrowed'), /Unknown loan status: "borrowed"/);
  assert.throws(() => parseLoanStatus(undefined), /Unknown loan status/);
});

test('parseMemberTier accepts every listed tier and rejects the rest', () => {
  for (const tier of MEMBER_TIERS) assert.equal(parseMemberTier(tier), tier);
  assert.throws(() => parseMemberTier('gold'), /Unknown member tier: "gold"/);
});

test('reserved is not a loan status', () => {
  assert.throws(() => parseLoanStatus('reserved'), /Unknown loan status: "reserved"/);
});

test('the loan statuses are exactly these four', () => {
  assert.deepEqual([...LOAN_STATUSES], ['available', 'on_loan', 'overdue', 'lost']);
});

test('the member tiers are exactly basic and plus', () => {
  assert.deepEqual([...MEMBER_TIERS], ['basic', 'plus']);
});
