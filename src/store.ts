import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseDatabase } from './parse.js';
import { emptyDatabase, type Database } from './types.js';

export function loadDb(path: string): Database {
  if (!existsSync(path)) return emptyDatabase();
  return parseDatabase(JSON.parse(readFileSync(path, 'utf8')));
}

export function saveDb(path: string, db: Database): void {
  writeFileSync(path, JSON.stringify(db, null, 2) + '\n');
}
