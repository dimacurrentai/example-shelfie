# shelfie

A tiny library and CLI for tracking an office book-lending shelf: books,
members and loans, kept in one local JSON file.

## Usage

```sh
npm install
npm run build

shelfie add-book b1 "The Pragmatic Programmer" "Hunt & Thomas"
shelfie add-member m1 Jonas
shelfie lend b1 m1
shelfie overdue
shelfie return b1
shelfie list
```

During development `npm run shelfie -- list` runs the TypeScript directly.

## Data file

Everything lives in `shelfie.json` in the current directory, or wherever
`SHELFIE_DB` points. The file is plain JSON and safe to edit by hand, but
shelfie refuses to load values it does not recognise (for example an
unknown book status) instead of guessing.

## Development

```sh
npm test
```

## Members and loan periods

Every member has a tier, which decides how long they can keep a book:

| Tier    | Loan period |
| ------- | ----------- |
| `basic` | 14 days     |
| `plus`  | 28 days     |

```sh
shelfie add-member m2 Aisha --tier plus
```

Without `--tier` a member is `basic`.

## Book statuses

| Status      | Meaning                                                              |
| ----------- | -------------------------------------------------------------------- |
| `available` | on the shelf                                                         |
| `on_loan`   | lent out and still within its loan period                            |
| `overdue`   | past its due date; set by `shelfie overdue`, with the day it began   |

`shelfie overdue` is what moves books to `overdue`, so run it regularly
(a daily cron job is plenty). Returning a book makes it `available` again.
