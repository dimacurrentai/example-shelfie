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
