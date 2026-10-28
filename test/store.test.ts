import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { JsonFileStore } from '../src/jsonFileStore.js';
import { addBook } from '../src/library.js';
import { MemoryStore } from '../src/memoryStore.js';
import { emptyDatabase } from '../src/types.js';

const tmpFile = () => join(mkdtempSync(join(tmpdir(), 'shelfie-')), 'shelfie.json');

test('a missing file is an empty database', () => {
  assert.deepEqual(new JsonFileStore(tmpFile()).read(), emptyDatabase());
});

test('saving leaves no temp file behind', () => {
  const path = tmpFile();
  new JsonFileStore(path).write(emptyDatabase());
  assert.deepEqual(readdirSync(dirname(path)), ['shelfie.json']);
});

test('write then read round-trips', () => {
  const store = new JsonFileStore(tmpFile());
  const db = emptyDatabase();
  addBook(db, { id: 'b1', title: 'Refactoring', author: 'Fowler' });
  store.write(db);
  assert.deepEqual(store.read(), db);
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
  assert.throws(() => new JsonFileStore(path).read(), /Unknown loan status: "borrowed"/);
});

test('a member without a tier is read as basic, an unknown tier throws', () => {
  const path = tmpFile();
  const file = (member: object) => JSON.stringify({ books: [], members: [member], loans: [] });
  writeFileSync(path, file({ id: 'm1', name: 'Wen' }));
  assert.equal(new JsonFileStore(path).read().members[0].tier, 'basic');
  writeFileSync(path, file({ id: 'm1', name: 'Wen', tier: 'gold' }));
  assert.throws(() => new JsonFileStore(path).read(), /Unknown member tier: "gold"/);
});

test('MemoryStore hands out copies, not shared state', () => {
  const store = new MemoryStore();
  const db = store.read();
  addBook(db, { id: 'b1', title: 'T', author: 'A' });
  assert.equal(store.read().books.length, 0);
  store.write(db);
  assert.equal(store.read().books.length, 1);
});

test('a real version 1 file is read, and saved back as version 2', () => {
  const path = tmpFile();
  copyFileSync(new URL('./fixtures/v1.json', import.meta.url), path);
  const store = new JsonFileStore(path);
  const db = store.read();
  assert.equal(db.books[0].status, 'overdue');
  assert.equal(db.members[0].tier, 'basic');
  assert.equal(db.loans[0].overdueSince, '2026-10-15T00:00:00.000Z');
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).version, undefined);
  store.write(db);
  const saved = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(saved.version, 2);
  assert.equal(saved.loans[1].dueAt, '2026-11-17T23:59:59.999Z');
});
