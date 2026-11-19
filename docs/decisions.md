# Decision log

Short records of decisions that shaped shelfie, oldest first. Each entry has
a date, a status, the context, what we decided and what follows from it.
The commit that made the change is the place for the details.

## 2026-09-29: Two member tiers, no `staff` tier

Status: accepted

Context: Loan periods were the same for everybody, so we introduced
`MemberTier` (2026-09-15): `basic` lends for 14 days and `plus` for 28 days.
On 2026-09-22 a third tier, `staff` (90 days), was added for people who keep
reference books on their desks.

Decision: Revert `staff` (2026-09-29). Books stayed off the shelf for a
quarter, and "staff" describes who someone is, not how long they need a
book. There are two tiers, `basic` and `plus`. If somebody needs a book for
longer, they take it off the shelf for good and tell the maintainers.

Consequences: `MEMBER_TIERS` is `['basic', 'plus']`. Adding a tier again
needs a new entry here that explains what is different from the last time.

## 2026-10-13: Overdue is a stored status

Status: accepted

Context: Until now a loan was overdue when its due date was before today;
nothing was stored. The reminder mails Aisha is building need to know
when a book became overdue (first nudge after three days, second after
ten). A computed flag only says "overdue now", and every run would have
to work the date out again and guess whether a reminder had gone out.

Decision: `overdue` is a value of `LoanStatus`. `shelfie overdue` runs
`sweepOverdue`, which moves `on_loan` books past their due date to
`overdue` and records `overdueSince` on the loan. Sweeping is idempotent.
Returning an overdue book makes it `available`; an overdue book cannot be
lent again until it is back.

Consequences: Status can be stale until the sweep runs. Cron the sweep.
Old data files stay valid, since `overdue` is only ever added.

## 2026-10-15: No `reserved` status

Status: rejected

Context: A `reserved` value for `LoanStatus` was proposed so that someone
could put their name on a book that is out. It would need a queue (who is
next?), a way to expire a hold, and a decision about what the loan
period means for a held book.

Decision: Do not add it. No queueing; first come first served. The shelf
has about a dozen members. If a book is out, ask the person who has it, or
wait until it is back.

Consequences: `LOAN_STATUSES` has no `reserved`, and a data file that
contains one is rejected on load like any other unknown value. Revisit
only if the shelf grows to the point where people regularly miss books
because there is no way to line up.

## 2026-10-27: Versioned data file, UTC timestamps, unknown values still fail

Status: accepted

Context: Loan dates were bare local dates (`2026-10-15`). The reminder
job runs on different machines and time zones, so the same book was
marked overdue up to a day early or late depending on who ran
`shelfie overdue`. Fixing that changes the shape of the file.

Decision: The file has a `version` field; the current version is 2.
Loan times (`lentAt`, `dueAt`, `overdueSince`) are UTC ISO 8601 instants.
A file with no version is version 1 and is upgraded when read: a loan is
lent at the start of its date and due at the end of its due date, UTC. The
upgrade is written back only the next time something is saved. There is no
downgrade. A version we do not know is an error.

Unknown enum values keep failing loudly. A status or tier read from disk
that is not in `LOAN_STATUSES` or `MEMBER_TIERS` throws; we never fall
back to a default such as `available`. This is deliberate. A silently
"fixed" value would hide a book, or give someone the wrong loan period,
and the file is small and hand-editable, so an error that names the value
is cheap to act on. The contrast: a field that is absent is legitimate in
an old file (no `tier` means `basic`), so absence has a default and
unrecognised values do not.

Consequences: Change the shape of the file only by bumping
`DATABASE_VERSION` and adding a step in `parse.ts`.

## 2026-11-17: A `lost` status

Status: accepted

Context: A copy of Designing Data-Intensive Applications went out on
2026-09-14 to a member who left the company at the end of October. It
sat in the overdue list for three weeks and the reminders kept going to
an address nobody read. Overdue means late and probably coming back; there
was no way to say gone, stop chasing.

Decision: `lost` is a fourth value of `LoanStatus`, after `available`, `on_loan` and
`overdue`. It is set by
hand with `shelfie lost <book>`, only for a book that is out. The overdue
sweep and the reminders skip it, and it cannot be lent. The loan record is
kept, so we know who had it last. If the book turns up, `shelfie return`
makes it `available` again.

Consequences: Replacement is a manual decision, outside shelfie. Old data
files stay valid.
