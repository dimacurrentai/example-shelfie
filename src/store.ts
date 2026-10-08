import type { Database } from './types.js';

/**
 * Where the shelf lives. The whole database is read and written at once;
 * that is all the CLI needs and keeps implementations trivial.
 */
export interface Store {
  read(): Database;
  write(db: Database): void;
}
