#!/usr/bin/env node
import { run } from './cli.js';

process.exitCode = run(process.argv.slice(2), {
  dbPath: process.env.SHELFIE_DB ?? 'shelfie.json',
  now: new Date(),
  out: (line) => console.log(line),
  err: (line) => console.error(line),
});
