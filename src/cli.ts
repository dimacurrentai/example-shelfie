import { parseArgs } from 'node:util';
import { addBook, addMember, findOverdue, giveBack, lend, markLost, sweepOverdue } from './library.js';
import type { Store } from './store.js';
import { parseMemberTier } from './types.js';

export interface Io {
  store: Store;
  now: Date;
  out: (line: string) => void;
  err: (line: string) => void;
}

export const USAGE = `usage: shelfie <command> [args]

commands:
  add-book <id> <title> <author>   put a book on the shelf
  add-member <id> <name> [--tier T] register a member; T is basic (default) or plus
  lend <book> <member>             lend a book
  return <book>                    take a book back
  lost <book>                      mark a book that is out as lost
  overdue                          mark and list loans past their due date
  list                             list every book and its status
`;

const day = (iso: string): string => iso.slice(0, 10);

function expect(args: string[], count: number, usage: string): string[] {
  if (args.length !== count) throw new Error(`usage: shelfie ${usage}`);
  return args;
}

export function run(argv: string[], io: Io): number {
  const [command, ...args] = argv;
  try {
    const db = io.store.read();
    let changed = false;
    switch (command) {
      case 'add-book': {
        const [id, title, author] = expect(args, 3, 'add-book <id> <title> <author>');
        addBook(db, { id, title, author });
        io.out(`added book ${id}`);
        changed = true;
        break;
      }
      case 'add-member': {
        const { values, positionals } = parseArgs({
          args,
          options: { tier: { type: 'string' } },
          allowPositionals: true,
        });
        const [id, name] = expect(positionals, 2, 'add-member <id> <name> [--tier basic|plus]');
        addMember(db, { id, name, tier: parseMemberTier(values.tier ?? 'basic') });
        io.out(`added member ${id}`);
        changed = true;
        break;
      }
      case 'lend': {
        const [bookId, memberId] = expect(args, 2, 'lend <book> <member>');
        const loan = lend(db, bookId, memberId, io.now);
        io.out(`${bookId} lent to ${memberId}, due ${day(loan.dueAt)}`);
        changed = true;
        break;
      }
      case 'return': {
        const [bookId] = expect(args, 1, 'return <book>');
        giveBack(db, bookId);
        io.out(`${bookId} returned`);
        changed = true;
        break;
      }
      case 'lost': {
        const [bookId] = expect(args, 1, 'lost <book>');
        markLost(db, bookId);
        io.out(`${bookId} marked lost`);
        changed = true;
        break;
      }
      case 'overdue': {
        // Persist the transition so reminders can tell when a book became overdue.
        if (sweepOverdue(db, io.now).length > 0) changed = true;
        for (const loan of findOverdue(db)) {
          io.out(
            `${loan.bookId}\t${loan.memberId}\tdue ${day(loan.dueAt)}\toverdue since ${day(loan.overdueSince ?? loan.dueAt)}`,
          );
        }
        break;
      }
      case 'list': {
        for (const book of db.books) {
          const loan = db.loans.find((l) => l.bookId === book.id);
          const where = loan ? `\t${loan.memberId}, due ${day(loan.dueAt)}` : '';
          io.out(`${book.id}\t${book.status}\t${book.title}${where}`);
        }
        break;
      }
      default:
        io.err(USAGE);
        return 2;
    }
    if (changed) io.store.write(db);
    return 0;
  } catch (error) {
    io.err(`error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}
