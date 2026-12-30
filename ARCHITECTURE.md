# Architecture: Sri Veeramathi Amman Thunai

How the app is built. Status: kept in step with `main` (the latest commit is in `git log -1`); what is still open is in `TASKS.md` (owner's local notes). For product intent see [PRD.md](./PRD.md); for visual rules see
[DESIGN.md](./DESIGN.md); for the protected layout code see
[function-expenses/HEART_LOGIC.md](./function-expenses/HEART_LOGIC.md).

---

## 1. Shape of the system

Three **static, client-side sites** in one repo (Accounts, the Dashboard and the small public Noticeboard). No server of our own, no build, no framework, no bundler. Plain HTML,
CSS and `<script defer>` files. All three talk straight to one **Supabase** project (Postgres + Auth) from the browser.

```
browser (Accounts)  --\
                       >-- Supabase (Postgres, Row Level Security, Auth)
browser (Dashboard) --/
        |
 Cloudflare Pages (builds from main: scripts/build-site.sh -> _site)  ->  veeramathi.pearlfox.io
```

Libraries (Supabase JS and, Dashboard only, Chart.js) are files in `vendor/`, pinned to a version and loaded with SRI hashes.
Fonts are files in `fonts/` (Inter, Poppins, Noto Sans Tamil, Noto Serif Tamil, all OFL). Nothing is loaded from another site.
Idle sign-out (`idle-logout.js`, loaded last on the four login pages): Accounts, Members and the Mobile-missing list sign out this browser after 30 quiet minutes, the Admin page after 15 (`{scope: "local"}`, so the shared login stays valid on other devices). A sleeping phone is signed out when it wakes.

## 2. Repo map

```
/                         shared files + docs
  income-categories.js    the extra income tables (INCOME_KINDS): one copy for both sites
  expense-lines.js        the expense table (EXPENSE_KIND)
  function-rules.js       who belongs to a function (eligiblePeople), FUNCTION_NAMES
  money-format.js         formatMoney (Indian grouping) and formatRupees (the one rupee-sign helper)
  member-order.js         the one member sort (compareMembers) and memberGroupOf
  password-toggle.js/.css show / hide password eye
  filter-clear.js/.css    clear (x) button + highlighted border on every .filter-input (Members, Accounts, Dashboard)
  input-rules.js          which characters each number box accepts (S.No., Roll No. with the donor D, mobile, amount and date filters, the Dashboard year): ONE table and ONE
                          capture-phase listener for the three pages. Receipt-number boxes are not in it: function-expenses/digits-only.js owns them
  button-zoom.js/.css     the one hover zoom of every button, in pixels
  confirm-dialog.js/.css  askDialog: the one small "are you sure / check these / type a name" popup
  gate-landing.css, gate-compact.css, gate-powered.css, gate-motion.js
                          the login gate of both sites (landing, compact card, "Powered by PearlFox" line, motion)
  scripts/build-site.sh (the folder that is put online), _headers (Cloudflare's security headers), scripts/backup-to-csv.mjs
tests/                    checks in headless Chrome (and a few without a browser); README, "Tests"
function-expenses/        Accounts + Members
functions-dashboard/      Dashboard + Invitation, supabase/schema.sql
noticeboard/              public read-only board (mobile-number login) + Gallery
```

### 2.1 function-expenses (Accounts)

| File | Role |
|---|---|
| `index.html`, `app.js` | Ledger sheet page: sign-in gate, function pills, sheet rows, the title block with the வரவு / செலவு buttons and the settings pill, tick handling |
| `members.html`, `members.js` | Members page; `member-address.js` is the address popup; `members-print.js` prints the list; `created-date.js` the Created column |
| `shared.js`, `save-failures.js/.css` | Helpers both pages use (formatting, aria labels, `registerLeaveSaver`, `trackedSave`); the "Not saved" banner, Retry and the leave-page guard. The name rules live here: `looseName` / `findNameOwner` (a name that only differs by a Tamil title, dots, spaces, commas or dashes is the SAME person, on add and on edit), `otherListTwinQuestion` (a confirm when a new person's mobile or English name is already in the OTHER list; a warning, not a block) and `nameFilterHits` (both name filter boxes search the Tamil and the English name) |
| `income.js` | The table engine for every வரவு tab and செலவு (`LINE_KINDS`), with the pinned header table and body table; `NAME_PHONE_PX` (the 210px phone name) |
| `all-view.js/.css`, `all-controls.js`, `all-payments.js`, `all-sums.js` | The Overview tab (code name `ALL_VIEW`): one table of every person, the head-tax tick and the other payment ticks, the red footer sums |
| `absent.js` | The "Ab." (absent) box on the sheet and the Overview |
| `tab-manage.js/.css`, `tab-slide.js`, `tabs-menu.js/.css` | Which வரவு tabs a function has; the slide between tabs; the one dropdown that replaces the pills on a phone |
| `filter-row-tall.css`, `line-filters.js/.css`, `name-suggest.js/.css`, `name-en-filter.css`, `roll-warning.js/.css` | Filter row of every line tab; name suggestions on donation tabs; the "no roll no." warning button (not shown on the tabs in `ROLL_LINK_OFF_KINDS`, now `pournami`) |
| `button-text-desktop.css` | Desktop only (1025px and wider, mouse): 15% bigger text on the function chips, the வரவு/செலவு tabs and the gear pill, and the Print button and Members list pills at the tabs' on-screen size; padding trimmed so buttons keep their size. Loaded by `index.html` and `members.html` (owner, 24 Dec) |
| `money-guard.js`, `money-rules.js`, `digits-only.js`, `enter-commit.js` | Asks before money that exists is changed; the money rules; digits-only receipt numbers (with a red flash when a letter is refused; the other number boxes are `../input-rules.js`); Enter finishes a cell |
| `function-lock.js/.css` | A completed function is read-only (also hides the delete cross) |
| `ledger-pin.css`, `income-pin.css`, `pin-layer.css`, `hbar.js/.css`, `touch-scroll.js/.css`, `scroll-calm.js` | Phone layout: only the Tamil name pinned, the pinned name kept above sliding boxes, the draggable sideways scrollbar in the footer, a swipe on a text box scrolls the table |
| `add-member-fab.js/.css` | The round + in the footer; its menu (two buttons: தலைக்கட்டு, Donors) opens the add popup |
| `add-member-popup.js/.css`, `edit-member-popup.js` | The add popup (full screen on a phone) and the Edit popup (the pen button) share one form |
| `member-address.js/.css`, `country-picker.js/.css`, `country-codes.js`, `address-data.js` | Address popups and the country-code list |
| `sheet-note.js/.css` | The last column (the Edit pen) |
| `date-picker.js/.css` | Own calendar popup; on touch it opens the phone's picker with `showPicker()` |
| `print.js`, `print-table.js` | Print / save as PDF through a print-only block |
| `missing-phones.html/.js/.css` | A printable A4 list of people with no mobile number |
| `expenses.css`, `style.css` | Styles. `style.css` has the Heart Logic layout |
| `supabase-config.js` | Project URL, public key, the fixed login email |

**Receipt files** (see section 6):

| File | Role |
|---|---|
| `receipt.js/.css` | The receipt box and its buttons (WhatsApp, Print receipt, Save and close, Cancel / Close) |
| `receipt-icon.js/.css` | The receipt icon next to each payment |
| `receipt-set.js` | Which receipts a person has in the open function (head tax first, then every paid line) |
| `receipt-carousel.js/.css` | The arrows, "2 / 4", the faded neighbours and the slide between receipts |
| `receipt-fit.js` | On a phone: makes the preview picture as tall as the room left in the box, so the buttons need little or no scrolling |
| `receipt-compact.css`, `receipt-wide.css` | `receipt-compact.css`: 601px and wider, only the space around the picture is trimmed. `receipt-wide.css` (loaded after it): from 601px wide AND 520px tall the card is two columns, picture left and options right (HEART_LOGIC 13h); a phone keeps one column |
| `receipt-image.js` (rules in `RECEIPT_RULES.md`), `receipt-art.js`, `receipt-gods.js` (Ganesha and Murugan beside the Amma, 25 Dec), `amount-words.js` | Draws the receipt as one 1080 x 1618 PNG on a canvas; the Amma photo as a data URL (`receipt-art.js` is loaded after the page, not from `index.html`); the amount in Tamil words |
| `receipt-pick.js`, `receipt-duplicate.js` | Which number to send to when a person has two; the "number already used anywhere in the project" block and the write guard (one receipt number, one payment) |
| `receipt-settings.js`, `receipt-folder.js` | The shared receipt counter, the settings pill and dialog; the chosen receipt folder (File System Access API, handle kept in IndexedDB) |
| `counter-layout.js`, `counter-form.js`, `counter-print.js/.css` | COUNTER PRINT (optional, removable; `RECEIPT_RULES.md` section 15): prints only the changing words, in black, on a pre-printed form. `counter-layout.js` = where each word goes; `counter-form.js` = the blank form for the press; `counter-print.js` = the page and the buttons. `receipt.js` calls it as `window.counterPrint?.sync()` |

Script load order on `index.html` (it matters), after the Supabase script: `supabase-config.js`, `button-zoom.js`, `member-order.js`,
`country-codes.js`, `shared.js`, `save-failures.js`, `date-picker.js`, the root files (`money-format.js`, `password-toggle.js`, `gate-motion.js`,
`filter-clear.js`, `expense-lines.js`, `income-categories.js`, `function-rules.js`), `digits-only.js`, `money-rules.js`, `income.js`, `tab-manage.js`,
`tabs-menu.js`, `function-lock.js`, `name-suggest.js`, `roll-warning.js`, `line-filters.js`, `address-data.js`, `absent.js`, `all-payments.js`,
`all-view.js`, `all-sums.js`, `all-controls.js`, `print-table.js`, `print.js`, `sheet-note.js`, `amount-words.js`, `receipt-image.js`, `receipt-folder.js`,
`receipt.js`, `receipt-set.js`, `receipt-sheet.js`, `counter-layout.js`, `counter-form.js`, `counter-print.js`, `receipt-carousel.js`, `receipt-fit.js`, `receipt-pick.js`, `receipt-duplicate.js`, `receipt-icon.js`, `receipt-settings.js`,
`tab-slide.js`, `hbar.js`, `touch-scroll.js`, `confirm-dialog.js`, `member-address.js`, `country-picker.js`, `add-member-popup.js`, `edit-member-popup.js`,
`add-member-fab.js`, `money-guard.js`, `enter-commit.js`, `app.js`. Receipt files read `app.js` globals only when a tick happens, never at load.
`receipt-carousel.js` and `receipt-fit.js` are optional: `receipt.js` calls them as `window.receiptCarousel?.` and `window.receiptFit?.`, so the box works without them.

### 2.2 functions-dashboard

| File | Role |
|---|---|
| `index.html`, `app.js` | Shell: sign-in gate, four tabs (Overview, Individual, Compare, Admin) and a Noticeboard button in the banner |
| `core.js` | First to load. Supabase client with its **own storage key**, small helpers |
| `data.js` | Loads every table once; `summarize()` is the one place totals are computed. `COLUMNS` lists what each screen reads: a screen that needs a new column must add it there |
| `overview.js`, `explore.js`, `admin.js` | Three of the four sections (`explore.js` is the Individual tab) |
| `functions-compare.js`, `functions-compare-charts.js` | The Compare tab: any two functions side by side (table, then grouped bars and two doughnuts with the same colour per source) |
| `person-income.js` | The Individual tab's per-person ledger: one column per income kind; `personTotal()` = ledger total + every kind of the row, used by the cell, the Total filter and the print report |
| `receipt-series.js` | Overview card: the வரவு grouped by receipt number in blocks of 100 (one receipt book each) |
| `receipt-view.js/.css` | Admin > Receipt View: a look-only table of every person with a carousel of that person's receipts for one function; no WhatsApp, Print or Save |
| `widgets.js`, `charts.js`, `compare.js`, `unpaid.js`, `print.js` | Pieces of those sections |
| `invitation.js` | The Admin card, full-screen preview, edit mode, the Show pages dropdown (five views); Print has no chooser: it prints the view on screen (a look, else the printer's sheets) |
| `invitation-rail.js` | The round page buttons on the left of the preview (pages, sheets, or T + pages in Rich Festive); a click goes to that page, the current one is filled |
| `invitation-pages.js` | Builds every page as HTML and lays them on sheets |
| `invitation-text.js` | The fixed wording |
| `invitation-cover.js` | Page 1 (cover) markup |
| `invitation-word.js`, `invitation-docx.js`, `docx-*.js` | The Word download (real `.docx`, no library) |
| `invitation-thumb.js/.css` | The WhatsApp thumbnail banner, the first page of the Rich Festive PDF |
| `invitation-preload.js` | Color and Rich Festive print: fetches the print-only pictures (frame, ornaments, gift cards; addresses read from the style sheets) before the print dialog opens, with a progress bar, so the first preview is complete |
| `address-pages.js` | Address Directory: puts the cards / Post Address entries on real A4 sheets (measures each block in the hidden `#ad-measure`, packs pages, `Page n of N`) and shrinks the sheets to fit a phone (`--ad-zoom`); the print prints the same sheets. Needs `core.js`. |
| `print-report.js/.css` | Dashboard header Print button: a tick dialog, then fills the off-screen `#pr-sheet` (outside `#app`) from the data and prints it on A4 (`@page pr`). Reuses `overviewChartDefs`, `scoreboardRowHtml`/`scoreboardTotalHtml`, `compareRows`, `unpaidHtml(funcs, true)`, `ledgerTotals`, `materialRowHtml`. Ticks kept in localStorage key `veeramathi-print-ticks`. |
| `address-directory.js/.css` | Admin card "Address Directory": Open reads `people` (its own column list, not `data.js`'s) and shows an A4 sheet with one `<table class="ad-card">` per person: Roll No. and name, then one row per address detail (the Members form's order) with the Home (`people.address`, left) and Postal (`people.postal_address`, right) address side by side, then `1st - mobile` and `2nd - mobile2`. Print / Save as PDF uses the browser's print dialog. Its overlay `#ad-overlay` sits OUTSIDE `#app` on purpose: `style.css` hides everything inside `#app` when printing. Print rules apply only under `body.ad-printing`, so the Invitation's printing is not touched |
| `completed.js`, `funds.js`, `log-history.js/.css`, `new-function-tabs.js/.css`, `copy-expense-lines.js` | Admin cards: Completed functions (lock), Fund Collections, Log History, the tab list in the Add Function popup, last year's expense lines copied into a new function |
| `entrance.css`, `gate-look.css` | The Admin page's landing motion; the Admin login card made the same size as the Accounts one |
| `invitation.css` | Page and print styles (inches) |
| `invitation-share.css`, `invitation-festive.css`, `invitation-gifts.css`, `invitation-thumb.css` | The WhatsApp looks (Normal, Color, Rich Festive). Loaded with `media="print"`; the Show pages button (`invitation.js`) switches them to `media="all"` to show the same pages on screen, and back. Every rule starts with a `body.inv-*` class, so none touches the app |
| `invitation/` | Ornaments and cover pictures |
| `scripts/women-fit.html` | Developer tool (not part of the website): draws the real invitation page 11 and lets the owner drag and resize the two colour women, then copies the three numbers `--hands-grow`, `--hands-drop`, `--hands-out` that go into `invitation.css`. `tests/invitation-closing-hands.mjs` reads the same three numbers from the CSS |
| `supabase/schema.sql` | The whole database in one file; `migrate-receipt-no.sql` is a one-time change |

### 2.3 noticeboard (public, read-only)

veeramathi.pearlfox.io/noticeboard/. A visitor types a mobile number; the database function `noticeboard_board` answers only for a number on the list.
It returns the person's own rows plus every name and payment of the newest function and the one before, and never a phone number. The page can only READ.
The login is "number only" (no SMS, no PIN): anyone who knows a valid number sees the whole board, and the Gallery is public. This was accepted by the owner.

| File | Role |
|---|---|
| `noticeboard-setup.sql`, `noticeboard-undo.sql` | Run once in the Supabase SQL Editor: the two functions (`noticeboard_phone_key`, `noticeboard_board`) and their rights; undo drops them |
| `index.html`, `board.css` | The sign-in card and the board (own card first, function chips, search, table with Roll No. pinned) |
| `board-text.js` | Every word, Tamil and English (`t("key")`); the Tamil/English choice is kept on the device |
| `board-data.js` | The one call to the database, and the Overview rules (columns, rows, order) using the shared `function-rules.js`, `member-order.js`, `income-categories.js` |
| `board-view.js`, `board-login.js` | Drawing the board; the number gate and "remember this device" |
| `gallery.html`, `gallery.js`, `gallery-photos.js`, `photos/` | The photo grid; to add a photo put the file in `photos/`, add one line to `gallery-photos.js`, push |

## 3. Data model (Supabase)

One file, `functions-dashboard/supabase/schema.sql`, safe to run again.

| Table | Holds | Notes |
|---|---|---|
| `people` | Members | unique `name`, `(member_group, coalesce(family_group, 0), member_no)` (S.No. restarts in each family table); `family_group` int (the family table of a thalaikattu member, NULL for others), `roll_number` (only தலைக்கட்டு members have one); `member_group` `thalaikattu` / `others` (run `backups/add-member-groups.sql` on an existing database); `avoid` boolean; `mobile2` (a second number); `created_at`; `address` jsonb (Home Address) and `postal_address` jsonb (Postal Address; run `backups/add-postal-address.sql` once on an existing database) |
| `people` (extra) | Donors' Roll No. and the no-repeat rules | `donor_no` (D1, D2 ..., unique, donors only); unique Tamil name, unique English name when there is no Tamil name; run `backups/donor-numbers-check.sql` then `backups/donor-numbers.sql` |
| `functions` | Events | `name` + `year` unique; `santha_amount` default 1200; `mudi_kanikai_amount` default 201 (the fixed முடி காணிக்கை price; `functions-dashboard/supabase/migrate-mudi-kanikai.sql`); `completed` / `locked` booleans (Dashboard > Admin > Completed functions; a function also locks itself after 15 January of its year; `migrate-function-lock.sql`); `hidden_income_kinds` text[] (standard வரவு tabs switched off for this function in the Dashboard's Add Function popup; the Accounts page then hides them; `migrate-hidden-tabs.sql`) |
| `ledger_entries` | Per member per function | unique `(function_id, person_id)`; `receipt_no`, `santha`, `santha_checked`, `donation`, `total`, `paid` (the row's note), `absent` (Ab.: away for this function only; `migrate-absent.sql`) |
| `expense_entries` | செலவு lines | `name`, `amount >= 0`, `note` |
| `income_entries` | Every extra வரவு line, and every fund-collection donation | `kind` (key from `income-categories.js`, or `fund:<fund id>` for a fund collection), `received_on`, `receipt_no`, `amount`, `name`, `note` |
| `fund_collections` | A named donation drive inside one function (e.g. Land Purchase in 2027), made in Dashboard Admin | `function_id`, `title`; one title per function. Becomes a tab on that function's Accounts page (table like நன்கொடை). Its money (`income_entries.kind = fund:<id>`) is NOT in the function's வரவு or balance: the Dashboard shows it apart (`fundSummaries` in `data.js`, tiles, Admin list) and the invitation prints it on its own page. Run `backups/fund-collections.sql` once |
| `receipt_counter` | One row: the shared "Next receipt number" | handed out by `take_receipt_number`, `give_back_receipt_number`, `set_receipt_counter` (`migrate-receipt-counter.sql`) |
| `change_log` | Log History (Dashboard > Admin) | written by triggers on every add, change and delete; the Dashboard shows the last 90 days (`migrate-log-history.sql`), and a receipt counter set back or replaced |
| `materials` | Nothing yet | The Dashboard reads it for a Materials tile and chart; nothing writes to it, so it stays empty. The invitation's gifts-in-kind page is wording in `invitation-text.js`, not this table |

Deleting a function cascades to its lines.

## 4. Auth and access

- Supabase Auth, email + password. Two accounts: Accounts (`accounts@veeramathi.local`) and Dashboard
  (`admin@veeramathi.local`). People type only the password.
- The two sites use different session storage keys, so signing in to one never signs in to the other.
- Row Level Security is on for every table. Policy: any **signed-in** user can read and write (the public key alone
  gets nothing). The two accounts are equal to the database; the separation is in the pages. The Dashboard is
  deliberately **not** read-only (see MEMORY.md, M7).
- Passwords are changed from Dashboard, Admin tab.

## 5. The table engine (Accounts)

`income.js` runs every வரவு tab and செலவு from a description object (`INCOME_KINDS` entries and `EXPENSE_KIND`):
which `columns`, which `field` each uses, optional `colWidths`, `totalLabel`, and for expense a `table` of its own.
Adding a tab means adding one entry to `income-categories.js` (never rename an existing `key`).

Each tab renders two tables, a pinned header table (`#income-thead-wrap`, inside `.sticky-top-stack`) and a body table
(`#income-tbody-wrap`), with identical literal-px `<col>` widths from `incomeColumnWidths(k)` so they cannot drift.
The header follows the body's sideways scroll and the other way round.

## 6. The receipt pipeline

1. A tick (`app.js`, the Overview's payment boxes) or a receipt icon (`receipt-icon.js`) calls `openReceiptBox(tr)` (`receipt.js`).
   If the receipt number is empty and numbering is on, the number comes from the shared counter (`receipt-settings.js`).
2. `receipt-set.js` lists the person's receipts in the OPEN function (head tax first, then every paid line of every payment tab; each line is its own
   receipt). With more than one, `receipt-carousel.js` adds the arrows, "2 / 4", the faded neighbours and a 250 ms slide. The slide switches the heading,
   count and number box at its START; the buttons are switched off (`inert`) until it lands, so Print cannot act on the old receipt. Pictures are
   cached per receipt. Under reduced motion the move is instant.
3. `receipt-image.js` draws the PNG (840 x 1173, always, RECEIPT_RULES rule 000) on a canvas: orange banner, four temple lines, the Amma (multiply-blended on cream), title and rows,
   amount in words (`amount-words.js`), an orange amount box with "/-", a right-aligned brown "Powered by PearlFox" capsule. One picture feeds the preview,
   WhatsApp, the saved file and the A5 print.
4. On a phone `receipt-fit.js` measures what is left of the screen and sets `--receipt-img-h` on the box (never under 200px, never over 46 percent of the
   screen or 420px); a MutationObserver re-fits when the red lines or the folder row appear. Wide screens keep the CSS value in `receipt.css`.
5. Buttons: WhatsApp (copies the picture and opens `https://wa.me/<number>` on laptop and phone alike; paste the picture in the chat; with two numbers it
   asks which first), Print receipt (A5 page), Save and close, Cancel / Close. There is no SMS button and no separate Save image button. All of them stay
   off while the receipt number is empty. Cancel (undo of the payment) exists only for the box opened by the tick and only until something was sent, printed
   or saved; for every other receipt the button reads Close.
6. With a receipt folder chosen (`receipt-folder.js`), WhatsApp, Print and Save and close file the PNG there first. Only laptop Chrome / Edge support the
   folder picker (`showDirectoryPicker`), so a phone should not show the "Choose Receipts folder" row.
7. **The receipt number is ONE counter for every device**: the table `receipt_counter` in Supabase, handed out by the functions `take_receipt_number`,
   `give_back_receipt_number` and `set_receipt_counter` (`functions-dashboard/supabase/migrate-receipt-counter.sql`). No signal means the number stays empty
   and is typed by hand; it is never made up. If that SQL is not installed, the page falls back to the old per-device counter
   (`localStorage["veeramathi.nextReceiptNo"]`). "Turn off numbering" (`veeramathi.receiptAutoOff`) is per device.
   The receipt folder handle is in IndexedDB `veeramathi-receipts`, also per device.
8. The rules for when a number is taken and what Cancel undoes are in `function-expenses/HEART_LOGIC.md` (13a, 13d, 13f, 13g).

## 7. The invitation pipeline

`invitation-pages.js` builds each page from `data.js` and the fixed wording, then lays pages on sheets. Page 9 x 12
in; two pages make an 18 x 12 in sheet; page count is rounded up to a multiple of 4. Row heights in the builder must
match the `--rh` each table gets in `invitation.css`, or the page flow miscounts.

Print modes (body classes set by `printAs()` in `invitation.js`): none for the booklet, `inv-sharing` for WhatsApp
Normal, `inv-sharing inv-festive` for Rich festive. Festive styles apply only under
`body.inv-festive #inv-share .inv-page` inside `@media print`, and swap the black ornaments for ready-tinted copies
(`toran-maroon.png`, `dancer-maroon.png`, `peacock-maroon.png`, `corner-gold.png`) by `content: url()`. CSS and SVG
colour filters were tried first; the real PDF drew faint boxes around the ornaments, so tinted files were used.

## 8. Cache-busting

Every CSS / JS file is loaded as `file?v=YYYYMMDDx`. Bump it on every change, on **every page** that loads the file.
There is no build step to do this, so it is a manual rule (RULES.md).

## 9. Deploy

Push to `main` -> Cloudflare Pages (project `veeramathi-amman`) runs `sh scripts/build-site.sh _site` and publishes `_site` -> live at `veeramathi.pearlfox.io`.
The build copies only what the pages need (no notes, SQL, tests or scripts). `backups/` is git-ignored. GitHub Pages is no longer used (30 Dec: `pages.yml` and `CNAME` removed).

## 10. Testing approach

Pages are login-gated, so layout and behaviour are checked with **headless Chrome driven over the DevTools
protocol**, against a stripped copy of the page with a **fake Supabase** (fake data, no network). Measure with
`getBoundingClientRect`, then view screenshots. This is simulation: it does not replace a real phone, a real
database save, or a real print dialog. MEMORY.md lists what has and has not been checked on real devices. The test
scripts of that kind live in `/tmp` and are not in the repo. What IS in the repo is `tests/`: the receipt tests (fixed 840 x 1173 size, fixed font sizes and label room, limits, the design lock), `gate-password.mjs` (the login gate loads with no script error and the password box takes 10 to 15 characters), `input-rules.mjs` (number boxes) and `person-ledger-total.mjs`. They need the repo served on port 8099 and `playwright-core` (README, "Tests").
