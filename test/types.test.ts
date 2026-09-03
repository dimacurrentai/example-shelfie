import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOAN_STATUSES, parseLoanStatus } from '../src/types.js';

test('parseLoanStatus accepts every listed status', () => {
  for (const status of LOAN_STATUSES) assert.equal(parseLoanStatus(status), status);
});

test('parseLoanStatus throws on unknown values', () => {
  assert.throws(() => parseLoanStatus('borrowed'), /Unknown loan status: "borrowed"/);
  assert.throws(() => parseLoanStatus(undefined), /Unknown loan status/);
});
