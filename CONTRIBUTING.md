# Contributing

## Commits

We use Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`,
`chore:`. The first line says what changed; the body says why. If a change
came out of a discussion or an incident, put that in the body, because the
git log is where the reasons live.

Reverts use the default `Revert "..."` subject and must explain why in the
body.

## Pull requests

- Work on a short-lived branch (`feat/...`, `fix/...`, `refactor/...`).
- A PR needs one approval from a CODEOWNER.
- Run `npm test` before pushing.
- Branches are merged with a merge commit so the branch stays visible in
  history.
- Small fixes and docs may go straight to `main` by a maintainer.

## Enumerations

`LoanStatus` and `MemberTier` are string-literal unions backed by a const
array, with a `parse...` function. When you add or remove a value:

- change the array, not just the type;
- write a note in `docs/decisions.md` explaining why;
- remember that values read from disk that are not in the array must keep
  failing loudly.

## Changing the data file

Bump `DATABASE_VERSION` in `src/types.ts`, add the upgrade step in
`src/parse.ts` so old files still load, add a fixture under
`test/fixtures/` and describe why in the commit body and
`docs/decisions.md`.
