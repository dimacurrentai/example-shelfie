import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addBook } from '../src/library.js';
import { loadDb, saveDb } from '../src/store.js';
import { emptyDatabase } from '../src/types.js';

const tmpFile = () => join(mkdtempSync(join(tmpdir(), 'shelfie-')), 'shelfie.json');

test('a missing file is an empty database', () => {
  assert.deepEqual(loadDb(tmpFile()), emptyDatabase());
});

test('save then load round-trips', () => {
  const path = tmpFile();
  const db = emptyDatabase();
  addBook(db, { id: 'b1', title: 'Refactoring', author: 'Fowler' });
  saveDb(path, db);
  assert.deepEqual(loadDb(path), db);
});

test('an unknown status in the file fails loudly', () => {
  const path = tmpFile();
  writeFileSync(
    path,
    JSON.stringify({
      books: [{ id: 'b1', title: 'T', author: 'A', status: 'borrowed' }],
      members: [],
      loans: [],
    }),
  );
  assert.throws(() => loadDb(path), /Unknown loan status: "borrowed"/);
});
