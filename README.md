# Sri Veeramathi Amman Thunai

Accounts, members and a dashboard for a kula deivam (family deity) temple society, plus a printable festival
invitation booklet. By **PearlFox**, live at <https://veeramathi.pearlfox.io>.

Two main static websites (Accounts and the Dashboard) and a small public read-only Noticeboard, in one repo, sharing one Supabase database. There is no build step: the HTML files open
straight in a browser and GitHub Pages serves the repo as it is.

Status: kept in step with `main` (the latest commit is in `git log -1`); what is still open is in [TASKS.md](./TASKS.md).

## The two sites

| Folder | Called | What it is for |
|---|---|---|
| `function-expenses/` | **Accounts** | Data entry. Members page, the house-heads ledger per function, the செலவு (expense) list, the extra வரவு (income) tables, receipts. |
| `functions-dashboard/` | **Admin Page** (the Dashboard) | Totals, charts, compare years, unpaid list, add functions, change passwords, the **Invitation** booklet and the **Address Directory**. |
| `noticeboard/` | **Noticeboard** | Public, read-only. A visitor types a mobile number that is on the list and sees the names and payments of the newest functions (never a phone number); also a photo Gallery. The Dashboard banner has a blue button to it. |

Files both sites load sit at the repo root: `income-categories.js`, `expense-lines.js`, `function-rules.js`, `member-order.js`,
`money-format.js`, `confirm-dialog.js/.css`, `button-zoom.js/.css`, `password-toggle.js/.css`, `filter-clear.js/.css`, `input-rules.js` (which characters each number box accepts), the login gate files
(`gate-*.css`, `gate-motion.js`), logos, favicons and the link-preview pictures (`og-login-accounts.jpg` for the main, Accounts and Members links, `og-login-admin.jpg` for the Admin link, `og-login-noticeboard.jpg` for the Noticeboard link: screenshots of the three login cards, 1200 x 630; all three were re-taken on 8 Jan from the live sign-in pages in a 1500x788 window scaled to 1200x630, so the kolam has its real size next to the card; the links carry ?v= so WhatsApp fetches the new picture).

## What it does

- **Members** (`function-expenses/members.html`): the society's house heads (தலைக்கட்டு, in family tables) and the Donors (Others),
  with address popups, two mobile numbers, date of birth, roll number (from 1001; donors get D1, D2 ...), an Avoid flag for people no
  longer active, a Created column, filters and print. A person is in ONE list only (தலைக்கட்டு or Donors): a new name that only differs by a Tamil title, dots or spaces is refused, and a
  mobile or English name that already sits in the other list asks first. Both name filter boxes search the Tamil and the English name. Number boxes (S.No., Roll No., mobile, dates) refuse letters.
- **Accounts** (`function-expenses/index.html`): opens on the **Overview**, one table of every person in the function with the head
  tax and each payment tick. Beside it: the தலைக்கட்டு ledger sheet (receipt number, head tax tick, Ab. absent box, an Edit pen),
  the வரவு tables (முந்தைய இருப்பு, உண்டியல், திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை, fund collections) and the
  செலவு free list. Autosaves; a failed save shows a "Not saved" banner and retries.
- **Add and Edit a person** from the round + in the footer or the pen: one popup (full screen on a phone).
- **Receipts**: ticking a paid box, or pressing a receipt icon, opens a box with the receipt picture. A person with several
  receipts in the open function gets arrows, "2 / 4" and a slide between them. Send by WhatsApp, print (A5) or save and close. On a desktop or tablet (601px wide and 520px tall or more) the box has two columns, the picture on the left and the options on the right; a phone has one column.
  Receipt numbers come from ONE shared counter ("Next 107" pill after the செலவு tab).
- **Phones**: a dropdown replaces the வரவு pills, a draggable scrollbar sits in the red footer, only the 210px Tamil name is pinned.
- **Completed functions** are locked (15 January of their year, or when the admin marks one): read-only on the Accounts page.
- **Dashboard**: Overview, Individual (one person's ledger), Compare (any two functions, as a table and as charts) and Admin tabs; unpaid list; **Receipt View** (a look-only carousel of every person's receipts); print or save as PDF.
- **Invitation booklet** (Dashboard, Admin tab): 12 pages, 9 x 12 in, preview with pinch to zoom, editable pages,
  print as a folded booklet, or as a WhatsApp PDF in a Normal or Rich festive look.
- **Address Directory** (Dashboard, Admin tab, under Invitation Design): Open shows one table per person on an A4 sheet: Roll No. and
  name, the Home and Postal Address side by side, and the two mobile numbers (1st - / 2nd -); Print / Save as PDF makes the PDF through the browser's print dialog.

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

## Tests

`tests/` holds checks that run in headless Chrome on the real pages with a fake database (no login, nothing is written), and a few that need no browser. They need
`playwright-core` (it is not in the repo: there is no `package.json`) and this Mac's Chromium (the path is at the top of `tests/receipt-samples.mjs` and
`tests/input-rules.mjs`). Serve the repo, then run one file:

```
python3 -m http.server 8099            # from the repo root, in a second terminal
node tests/input-rules.mjs             # number boxes refuse letters (and digits-only.js still flashes)
node tests/receipt-design-lock.mjs     # the receipt picture is exactly the approved one
node tests/person-ledger-total.mjs     # Per-Person Ledger total (no browser needed)
node tests/workflows-pinned.mjs        # every GitHub Action is pinned to a commit hash (no browser needed)
node tests/no-personal-data.mjs        # no real-looking phone number, key or member-list file in the repo (no browser needed; run before every push)
```

What each receipt test guards is in [function-expenses/RECEIPT_RULES.md](./function-expenses/RECEIPT_RULES.md). The design lock may only be re-saved
(`--accept`) after the owner has approved the new picture.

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
| [function-expenses/RECEIPT_RULES.md](./function-expenses/RECEIPT_RULES.md) | The receipt picture's rules and the tests that guard it (the design is locked) |
| [AUDIT_REPORT.md](./AUDIT_REPORT.md) | The 2026-11-15 audit and what was fixed |
| [HARDENING-PLAN.md](./HARDENING-PLAN.md) | The step-by-step plan to keep the site clean, safe, secure, fast and consistent |
| [RESTORE.md](./RESTORE.md) | Restoring the database from a backup |
