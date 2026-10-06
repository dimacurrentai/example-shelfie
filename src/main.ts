#!/usr/bin/env node
import { run } from './cli.js';
import { JsonFileStore } from './jsonFileStore.js';

process.exitCode = run(process.argv.slice(2), {
  store: new JsonFileStore(process.env.SHELFIE_DB ?? 'shelfie.json'),
  now: new Date(),
  out: (line) => console.log(line),
  err: (line) => console.error(line),
});
