# Sri Veeramathi Amman Thunai

Accounts, members and a dashboard for a kula deivam (family deity) temple society, plus a printable festival
invitation booklet. By **PearlFox**, live at <https://veeramathi.pearlfox.io>.

Two static websites in one repo, sharing one Supabase database. There is no build step: the HTML files open
straight in a browser and GitHub Pages serves the repo as it is.

Status as of commit `2384bb7` (29 Dec 2026) plus the uncommitted work listed at the top of [TASKS.md](./TASKS.md).

## The two sites

| Folder | Called | What it is for |
|---|---|---|
| `function-expenses/` | **Accounts** | Data entry. Members page, the house-heads ledger per function, the செலவு (expense) list, the extra வரவு (income) tables, receipts. |
| `functions-dashboard/` | **Admin Page** (the Dashboard) | Totals, charts, compare years, unpaid list, add functions, change passwords, the **Invitation** booklet and the **Address Directory**. |

Files both sites load sit at the repo root: `income-categories.js`, `expense-lines.js`, `function-rules.js`, `member-order.js`,
`money-format.js`, `confirm-dialog.js/.css`, `button-zoom.js/.css`, `password-toggle.js/.css`, `filter-clear.js/.css`, the login gate files
(`gate-*.css`, `gate-motion.js`), logos, favicons and `og-image.jpg`.

## What it does

- **Members** (`function-expenses/members.html`): the society's house heads (தலைக்கட்டு, in family tables) and the Donors (Others),
  with address popups, two mobile numbers, date of birth, roll number (from 1001; donors get D1, D2 ...), an Avoid flag for people no
  longer active, a Created column, filters and print.
- **Accounts** (`function-expenses/index.html`): opens on the **Overview**, one table of every person in the function with the head
  tax and each payment tick. Beside it: the தலைக்கட்டு ledger sheet (receipt number, head tax tick, Ab. absent box, an Edit pen),
  the வரவு tables (முந்தைய இருப்பு, உண்டியல், திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை, fund collections) and the
  செலவு free list. Autosaves; a failed save shows a "Not saved" banner and retries.
- **Add and Edit a person** from the round + in the footer or the pen: one popup (full screen on a phone).
- **Receipts**: ticking a paid box, or pressing a receipt icon, opens a box with the receipt picture. A person with several
  receipts in the open function gets arrows, "2 / 4" and a slide between them. Send by WhatsApp, print (A5) or save and close.
  Receipt numbers come from ONE shared counter ("Next 107" pill after the செலவு tab).
- **Phones**: a dropdown replaces the வரவு pills, a draggable scrollbar sits in the red footer, only the 210px Tamil name is pinned.
- **Completed functions** are locked (15 January of their year, or when the admin marks one): read-only on the Accounts page.
- **Dashboard**: Overview, Explore and Admin tabs; compare years; unpaid list; print or save as PDF.
- **Invitation booklet** (Dashboard, Admin tab): 12 pages, 9 x 12 in, preview with pinch to zoom, editable pages,
  print as a folded booklet, or as a WhatsApp PDF in a Normal or Rich festive look.
- **Address Directory** (Dashboard, Admin tab, under Invitation Design): Open shows one table per person on an A4 sheet: Roll No. and
  name, the Postal and Home Address side by side, and the two mobile numbers (1st - / 2nd -); Print / Save as PDF makes the PDF through the browser's print dialog.

## Sign-in

Each site has its own Supabase Auth account and its own password. People only type the password; the email is fixed
in each `supabase-config.js`. Full details: [functions-dashboard/README.md](./functions-dashboard/README.md).
Passwords are never stored in this repo.

## Run locally

Open `function-expenses/index.html` or `functions-dashboard/index.html` in a browser. They talk to the real
database, so you sign in with the real password. For a server that never caches, use
`python3 function-expenses/_nocache_server.py`.

## Deploy

Push to `main`. The workflow `.github/workflows/pages.yml` publishes the whole repo to GitHub Pages
(`CNAME` is `veeramathi.pearlfox.io`). It takes about 20 to 60 seconds. Check it:

```
gh run list --limit 1
curl -s https://veeramathi.pearlfox.io/function-expenses/ | grep "v="
```

## Backups

`node scripts/backup-to-csv.mjs` asks for the Dashboard password (typed hidden, never saved) and writes one CSV per
table to `backups/<timestamp>/`. That folder is git-ignored because it holds names and phone numbers.

## The docs

| File | Read it for |
|---|---|
| [PRD.md](./PRD.md) | What the product must do and for whom |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | How it is built |
| [DESIGN.md](./DESIGN.md) | Colours, fonts, layout rules, invitation look |
| [RULES.md](./RULES.md) | How we work on this repo (hard rules first) |
| [TASKS.md](./TASKS.md) | What is open |
| [MEMORY.md](./MEMORY.md) | Decisions and why, lessons, what was and was not tested. Read this first in a new session. |
| [function-expenses/HEART_LOGIC.md](./function-expenses/HEART_LOGIC.md) | The protected code of the Accounts site |
| [AUDIT_REPORT.md](./AUDIT_REPORT.md) | The 2026-11-15 audit and what was fixed |
