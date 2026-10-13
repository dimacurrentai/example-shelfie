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
