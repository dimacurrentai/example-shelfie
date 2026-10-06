import { parseDatabase } from './parse.js';
import type { Store } from './store.js';
import { emptyDatabase, type Database } from './types.js';

/**
 * Keeps the database as JSON text so every read goes through the same
 * validation as a file read, and callers cannot share mutable state.
 */
export class MemoryStore implements Store {
  private json: string;

  constructor(initial: Database = emptyDatabase()) {
    this.json = JSON.stringify(initial);
  }

  read(): Database {
    return parseDatabase(JSON.parse(this.json));
  }

  write(db: Database): void {
    this.json = JSON.stringify(db);
  }
}
