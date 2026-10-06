import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { parseDatabase } from './parse.js';
import type { Store } from './store.js';
import { emptyDatabase, type Database } from './types.js';

export class JsonFileStore implements Store {
  private readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  read(): Database {
    if (!existsSync(this.path)) return emptyDatabase();
    return parseDatabase(JSON.parse(readFileSync(this.path, 'utf8')));
  }

  /** Writes to a temp file next to the target and renames it into place. */
  write(db: Database): void {
    const tmp = `${this.path}.tmp`;
    writeFileSync(tmp, JSON.stringify(db, null, 2) + '\n');
    renameSync(tmp, this.path);
  }
}
