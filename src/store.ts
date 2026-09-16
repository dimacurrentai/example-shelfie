import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { parseDatabase } from './parse.js';
import { emptyDatabase, type Database } from './types.js';

export function loadDb(path: string): Database {
  if (!existsSync(path)) return emptyDatabase();
  return parseDatabase(JSON.parse(readFileSync(path, 'utf8')));
}

/** Writes to a temp file next to the target and renames it into place. */
export function saveDb(path: string, db: Database): void {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2) + '\n');
  renameSync(tmp, path);
}
