# Memory: Sri Veeramathi Amman Thunai

Durable project memory: decisions and why, lessons learned, repo state, and what was and was not verified. Read this
first in a new session. Open work lives in `TASKS.md` (owner's local notes); standing rules in [RULES.md](./RULES.md).
Last updated 26 Dec 2026. Kept in step with `main`; what is still open is at the top of TASKS.md.

---

## 1. People and context

- **Owner**: Manvi (PearlFox). Works one small request at a time, often about phone layout, and says "commit and push"
  or "yes" when ready.
- **Users**: a temple society (clerk, treasurer, office-bearers). Data is Tamil. 82 members on 2026-11-16; the Admin check of 29 Dec showed 87 தலைக்கட்டு and 137 donors.
- **Festival**: தை திருவிழா, in Thai month. The invitation printed in a given year is for the festival of the
  **next** year (2026 accounts, January 2027 festival).
- **Hosting**: public repo `dev-pearlfox/veeramathi-amman`, branch `main`, GitHub Pages, domain
  `veeramathi.pearlfox.io`.

## 2. Decisions and why

| Decision | Why |
|---|---|
| All tab filters (all-view.js `allFilters`) apply to BOTH groups | Owner wanted thalaikattu and Donors to read as one continuous table; kept in a variable, not read back from the boxes, because the header is redrawn on each visit |
| Add member popup on the Accounts page (`add-member-popup.js`) is a plain fixed overlay (z-index 900), not a `<dialog>` | A modal `<dialog>` sits in the browser's top layer, above the Postal Address (1000) and country list (1200) popups opened from inside it |
| The popup waits for its new row to stay put before blinking (`amRowOf`) | A tab switch draws the table twice; measured: the first row was replaced 15ms later and the blink on it was lost |
| The receipt box is a carousel of one person's receipts in the open function (`receipt-set.js`, `receipt-carousel.js/css`): the head tax, then every paid line of every payment tab; each line is its own receipt | The paper book has one receipt per payment. WhatsApp stays one by one (no "send all"); Cancel (undo of a fresh tick) belongs to that new payment only, other receipts read Close |
| One receipt picture (`receipt-image.js`) feeds the preview, WhatsApp, saved PNG and A5 print. Order: orange banner, four temple lines, the Amma (drawn with `multiply`, no white panel), title, rows, amount in words (`amount-words.js`), orange amount box with "/-", right-aligned brown Powered by capsule | Owner choices 26-28 Dec after studying the paper receipt. The banner gradient ends in `bandEnd` (deep orange), not `red`, which stays for the temple's name. The amount shrinks only if it would touch a long label. Receipts already sent keep their old look. Other designs are kept outside the repo in `Veeramathiymman-receipt-designs/` |
| The + menu items are buttons (`data-add="thalaikattu\|others"`), not links to `members.html?add=`; `add-member-arrive.js` and the `?add=` handling were DELETED (29 Dec) | The owner answered "yes" to deleting the old links. Nothing else used them; the popup is the only add route from the Accounts page |
| Carousel slide: the heading, "2 / 4" and the number box change at the START of the slide; the action buttons are `inert` until it lands (`rcLock`) | The old text lagged behind the picture, and Print pressed in that gap printed the OLD receipt. Measured: reachable false for 250 ms, then true; a real click mid-slide was not heard |
| Receipt preview on a phone is as tall as the room left (`receipt-fit.js`, measured), floor 200px, ceiling 46% of the screen or 420px | Owner asked for the buttons without scrolling. A fixed `calc(100vh - 590px)` was tried first and made the picture small even for people with no red warning lines, so the room is measured instead. 390x844 and 430x932 fit; 360x640 with both red lines still scrolls about 48px |
| WhatsApp "this number is not on WhatsApp" for a number that is typed right comes from WhatsApp, not from our code | `receiptPhone` builds `https://wa.me/91<number>` correctly. The remedy is to check the number, or use Print / Save; an optional hint under the button was offered, not chosen |
| Two static sites, one Supabase DB, no build | Cheap, nothing to host or maintain, easy for the owner to open and check |
| Two separate logins (Accounts, Dashboard) with separate session keys | The clerk who enters data should not see or change the Dashboard's admin tools |
| Dashboard is **not** read-only (audit M7) | Its Admin tab adds functions, sets the head-tax price and changes passwords |
| RLS: any signed-in user reads and writes | Simple; the separation is in the pages, not the database |
| வரவு / செலவு tables use a pinned header table plus a body table with identical literal-px `<col>` widths | A single table with a sticky `th` cannot pin under the stack and scroll sideways. The shared width function keeps them aligned |
| Date tap on touch calls `showPicker()` | The custom calendar is desktop only; phones need their own picker |
| Receipt is a picture, sent through the device's share sheet; the laptop copies it and opens the chat | A WhatsApp link cannot attach a picture. The owner declined a paid messaging service, so this is the chosen route |
| Receipt numbering counter: ONE shared counter in Supabase (`receipt_counter`, 14 Dec); `localStorage` is only the fallback when that SQL is missing | The first version was per device (a second phone had to be set up and numbers could repeat). No signal means the number stays empty and is typed by hand, never made up |
| Receipt folder via File System Access API (laptop Chrome / Edge only) | Lets the laptop file receipts automatically. Chrome refuses Downloads itself, so the user makes a "Receipt" folder inside it. Other devices fall back to a download |
| Receipt file name `<no>_தலைக்கட்டு_இரசீது_<full name>.png` | Owner chose the Tamil word இரசீது over "rasithu". Empty number is left out |
| The settings gear lives in the title block as a pill after செலவு ("Next 107"), not in the page header | Owner's request: next to the செலவு tab, round gear inside the pill, with the next receipt number |
| Invitation page 9 x 12 in, sheet 18 x 12 in, imposed 12\|1, 2\|11, 10\|3, 4\|9, 8\|5, 6\|7 | Matches the print shop's PDF |
| Booklet print stays black and white; WhatsApp is colour; **Rich festive** is an extra WhatsApp option | Owner wanted a modern colour version for WhatsApp but the print shop copy unchanged |
| Rich festive tints ornaments with pre-made PNGs, not CSS or SVG filters | Filters drew faint boxes around the ornaments in the real PDF |
| Cover: Ganesha left, Amma centre, Murugan right | Owner supplied the two pictures. Amma is cropped from the old cover art |
| Carry-forward (முந்தைய இருப்பு) counts only when one year is selected | Across years it would count the same rupees twice |
| Tamil text left on the device font | Noto Sans Tamil is 28 percent wider and broke the fixed-px layout |
| Donation tabs get a mobile column; exact member name copies the member's mobile (replacing a typed one), once, no link | Owner's choice among three options. A link would need a database change. Exact match only, so a shortened name will not match |
| Income total labels: carry-forward, உண்டியல் and பௌர்ணமி say "மொத்தம்" | Owner's choice; other tabs pending |
| Accounts sheet lists தலைக்கட்டு members only (12 Dec) | Donors (Others) live on the Members page's Donors tab; this reverses 22 Nov, when donors were listed after the heads. A donor's old ledger row stays in the DB and the Dashboard still counts it (HEART_LOGIC 9b) |
| Admin page motion copies the Accounts page's (12 Dec) | The owner asked for the same feel. Own `functions-dashboard/entrance.css` (green glow, no Accounts-only selectors); the skeleton hides the sections with `display:none`, so `endLanding()` MUST run before a section is drawn or Chart.js sizes a chart inside a hidden box (tested). The sticky tabs only fade, never transform. The landing's block delays (entrance.css), `ENTER_LINGER_MS` (app.js) and the numbers/charts (core.js `landingDelayMs`) must change together. Button hover zoom here is the page's own (`body { --button-zoom }` in style.css, not :root, because the shared button-zoom.css also sets :root and loads later; wide controls get a smaller value) |
| A person is in ONE list only, head tax (தலைக்கட்டு) or Donors, never both (26 Dec) | The owner's rule. Duplicates came from an exact-match name check (dots and titles slipped through) and from address-book imports that added donors with no phone match. `findNameOwner` now ignores a Tamil title (திரு, திருமதி, செல்வி), dots, spaces, commas and dashes, on add AND on edit; English titles are NOT stripped; the database unique check on `name` stays exact. `otherListTwinQuestion` is a confirm box (a WARNING, not a block) when a new person's mobile or English name is already in the other list, because relatives share phones and namesakes exist. In HEART_LOGIC |
| Duplicates were merged by keeping the MEMBER row that has the head-tax payment (26 Dec) | The ledger's 1,200 ticked matches the 2026 paper list of payers. The donor row's addresses were copied to the member first. A different person with the same name and a relative who shares a phone were kept as they are |
| Both name filter boxes search both names (26 Dec) | A clerk types the English name in the Tamil box, or the other way round, and still finds the person (`nameFilterHits`, `shared.js`) |
| The English Name filter box is apricot peach on the Accounts tabs and on Members (26 Dec) | So it is not mistaken for the Tamil name box next to it. One variable, `--filter-name-en-bg` in `name-en-filter.css` |
| The receipt popup is two columns on desktop and tablet, one on a phone (26 Dec) | Owner: "the receipt needs a big preview". 601px wide and 520px tall or more (`receipt-wide.css`); a tablet keeps two sections. HEART_LOGIC 13h |
| Number boxes refuse letters (26 Dec) | `inputmode="numeric"` only changes a phone's keypad. `input-rules.js` is one table and one listener for the three pages; the Roll No. filter allows the donor letter D. Receipt-number boxes stay with `digits-only.js` (it also flashes the box red) |
| The function label is `name - year` everywhere (26 Dec) | Receipt, invitation thumbnail badge and PDF file name: `தை திருவிழா - 2027`. No brackets. One helper, `functionLabel` (`function-rules.js`) |
| The repo stays PUBLIC; no real names, addresses or phones in it (26 Dec) | A 2026 invitation PDF had been committed since the first commit and a first name sat in two archived SQL files: both were wiped from the whole history with `git filter-repo` and a force-push. `functions-dashboard/invitation-text.js` (real first names, the committee's printed contact numbers, donors' towns) was left in on purpose: owner's decision |
| Roll numbers of the first 86 heads renumbered in sheet order (26 Dec) | Owner: roll numbers should run in series; four people added after the first numbering (1083 to 1086) sat out of order. 56 people changed, 13 donation lines followed. Done with SQL the owner ran: backup tables, preview, one all-or-nothing script (`renumber-rolls-1` to `-4` in `functions-dashboard/supabase/`). A roll is fixed to its person afterwards, and the database enforces it: trigger `keep_roll_numbers` refuses any change of `roll_number` or `donor_no` once given (`lock-roll-numbers.sql`), and `never_reuse_roll_numbers` gives a new person the next number above the highest EVER given, even if the holder of the highest was deleted (`never-reuse-roll-numbers.sql`, table `roll_high_water`). A donor and members from 1087 up were not touched. HEART_LOGIC 9b |

## 3. Lessons learned

- **Measure, then look.** Layout claims were checked with `getBoundingClientRect` in headless Chrome, then a
  screenshot. "Looks fine" without measuring has been wrong before.
- **Real PDF output differs from screen.** A colour filter looked right on screen and drew boxes in the real PDF.
  Test the real output path.
- **A stale cached script can blank a page.** Bump `?v=` everywhere, every time.
- **An invisible overhang eats taps.** `#sheet-title` overhung row 1 and swallowed taps and swipes (fixed with
  `pointer-events: none`; controls inside re-enabled). The தலைக்கட்டு sheet had the same overhang: fixed 28 Dec
  (owner permission), the rule now holds in every view.
- **Headless `printToPDF` of the full dashboard hangs** (also for the existing Normal mode), so a PDF of the whole
  booklet has not been produced in tests. A small page with the same styles exports fine.
- **Do not guess when an attachment is missing.** Ask for typed numbers.
- **Process**: killing leftover servers and Chrome processes after tests avoids port clashes; use a unique debug port
  per run; load screenshots in a separate step from the one that creates them.
- **SQL for the owner (23 Dec 2026)**: `income_entries.receipt_no` is TEXT (compare with `'680'`, not `680`); every `id` is a UUID, so `min(id)` fails (use `min(id::text)`); `people.name` is unique. Run each script as one transaction so an error changes nothing. A syntax checker (sqlglot) cannot catch type errors, so say "not run on a database".
- **Search for an owner before adding a listener (26 Dec).** `input-rules.js` first cleaned the receipt-number boxes that `digits-only.js` already owned; because it loaded first, `digits-only.js` never saw a letter and its red flash stopped. A test now checks the flash.
- **A commit ID in a doc dies when history is rewritten (26 Dec).** 15 IDs cited in the docs did not exist in this clone at all, and 8 more changed in the wipe. All were re-mapped by commit message and the "status as of commit" lines now say the docs are kept in step with `main`. Say what a commit did; do not rely on the ID.
- **Look at the whole repo before a global replace (26 Dec).** The first name was also in a live JS file; replacing it everywhere would have printed "V.NAME" in the invitation. The wipe used a pattern that only matches the SQL files (`%name%`), and the result was compared with the working folder.
- **macOS shell**: `grep` has no `-P` (use `rg` or Python), there is no `timeout`, and `/bin/sh` has no `<( )`. `.gitignore` takes no trailing comment on a pattern line.
- **An exact name check is not a duplicate check.** Compare names loosely (titles, dots, spaces) and compare the mobile across both lists, but only WARN on a shared mobile.
- **A roll lives in two places (26 Dec).** `people.roll_number` and the TEXT copy `income_entries.roll_no`. Changing one leaves payments pointing at the wrong person. The lock trigger also blocks changes to a locked year's lines, so a script that changes them must switch it off inside its transaction and check it is back on.

## 4. Repo state

Latest commits on `main` (newest first; dates are the committer's clock, the docs use the owner's calendar). The commit IDs were all renewed on 26 Dec (history wipe, see RULES 7); the older rows were re-mapped by commit message.

| Commit | What |
|---|---|
| `3cb8dec` | `input-rules.js` leaves the receipt-number boxes to `digits-only.js` (the red flash works again); test added |
| `e264f36` | HEART_LOGIC 13h: note on the two-column receipt popup and where its limits live |
| `2fec8d0` | Invitation: the function label has a dash (thumbnail badge and PDF file name) |
| `85439a3` | The 2026 invitation PDF removed from the repo; every PDF in `Invitation-softcopy/` git-ignored (history wiped the same day) |
| `e402786` | Number boxes refuse the wrong characters (`input-rules.js`, `tests/input-rules.mjs`) |
| `06da03e` | English Name filter box apricot peach on Members too |
| `dc03e86` | One person, one list (`findNameOwner` loose, `otherListTwinQuestion`) |
| `be20be8`, `6db6032` | Both name boxes search both names; taller filter rows |
| `61e02cc` | Receipt popup: two columns on desktop and tablet |
| `e486901` | Receipt: the function label is name - year; design lock re-saved |
| `21478f2`, `aa1c2fb`, `507ffb3`, `b80ce16`, `c1bd390` | Other session: Dashboard Individual and Compare tabs, per-person ledger columns and the corrected Total, receipt series card, Receipt View |
| `a8bd71e` | Rename "தலைக்கட்டு விவரம்" to "உறுப்பினர் விவரம்" (footer button and Members heading, text only) |
| `2cf553f` | No red "No roll no. · Link" button on the பௌர்ணமி / முடி காணிக்கை tab (`ROLL_LINK_OFF_KINDS`) |
| `d6446f1` | Post Address sheets: 8 mm bottom margin and a smaller safety gap (more rows per sheet) |
| `8162d3f` | Login pages: Accounts softer orange, Admin card the same size as Accounts (keeps green), compact height |
| `4aa8e98` | Receipts: carousel, smooth slide, the new picture (temple lines, amount in words, orange banner, "/-", Powered by capsule) |
| `59f46bb` | Overview first, rupee sign everywhere (`formatRupees`), donor dash, Explore cards, copied expense lines |
| `70b11f7` | One hover zoom for every button; Edit pen and popup; add-member popup; Save image removed from the receipt box |
| `2726fda`, `06c591a` | Login gate: Powered by PearlFox, compact area, 10-character box, shake / success motion |
| `1a885e6` | Faster start: receipt photo loads after the page, fonts no longer block |
| `0fd0f21`, `93852fe`, `3813673` | Phones: pinned name above sliding boxes, swipe vs tap on text boxes, dropdown, footer scrollbar, 210px name |
| `fee5ba5` | Overview tab, Roll No. on every tab, Created column, + menu, line filters |
| `7ce2744`, `71f7879`, `88e0f04` | The first receipt box, settings pill and numbering, the Ganesha / Murugan cover |

Another session works in the same files (the Dashboard, the login cards, the Noticeboard). Before a commit run `git status` and `git fetch`, stage only your own hunks, and say plainly which changes are not yours.
The private invitation PDFs are git-ignored and must stay out of git (RULES 7).

Deployed through `pages.yml` (about 20 to 60 seconds after a push to `main`).

## 5. What was and was not verified

**Verified** (headless Chrome, stripped copy, fake Supabase; JS `node --check`):
- Settings pill layout at 360, 390, 430 and 1280 px; same row and same height as செலவு; no sideways overflow.
- Numbering flow: set 107, tick fills 107, pill shows 108, survives switching tabs, Turn off resets it.
- Receipt folder: all four actions file the picture (with an OPFS stand-in for the folder picker), the no-folder and
  denied-permission and unsupported paths.
- Receipt file-name rule (in node only).
- Invitation: 12 pages in Normal and Rich festive through the real print button flow; the Normal mode has no
  festive class; a small test page printed to a real PDF with clean ornaments.

**Not verified**: a real phone or tablet, a real database save of the new features, real printing, a real WhatsApp
PDF, the real folder picker, a duplicate-number guard (does not exist), a full-booklet PDF. See TASKS.md section 1.

**26 Dec work (one person one list, name rules and filters, receipt popup, number boxes, label, privacy)**
- Verified: `node --check` on every changed file; the 9 receipt suites including the design lock; `tests/input-rules.mjs` (27 checks, typing, pasting, the caret, and the real Accounts, Members and Dashboard pages); 13 name-rule checks on made-up names (a throw-away script, not kept); the data cleanup in Supabase by the result tables the owner pasted back.
- Not verified: any of it on a real phone or tablet; the confirm box for the other list in the live app; the receipt popup on a person with two receipts; the clear (x) button and filled-box border on the new filter row; a function with head tax off; the earlier Ab. move at 360, 390, 430 and 1280px.
- The three duplicate-cleanup backup tables in Supabase were dropped by the owner on 26 Dec after the check.

## 5a. Invitation booklet, 2026 Final proof (12 Dec 2026, committed)

- The designer's PDF (12 pages, 6 sheets at 18 x 12 in) is what is printed; the app's booklet is a draft and the WhatsApp PDF. The proof's text is
  outlined curves, so it was read from page renders and typed in by hand. Receipt books are the source of truth for spellings.
- Every decision (page 12 amounts, thirupani sort = amount then name, 23 donor and 7 head-tax name changes, the designer credit line, page 10 spellings)
  is in `backups/invitation-2026-final/make-doubts-pdf.py` (it builds the review PDF from the CSVs and SQL, nothing typed twice).
- Page 12 temple costs (Iyer 65,000, cleaners 26,000, abhishekam 45,740) are typed per year in `INV_TEXT.templeCosts` (invitation-text.js). **Changed 23 Dec 2026:**
  these three are ALSO expense lines in the database now (the 2026 expense list totals 3,37,000), so page 12 shows them on their own rows, takes them OUT of the festival
  row (200,260) and does not add them again (total 3,37,000, closing balance 89,228). Before, it added them on top and the app's page 12 read 4,73,740 and -47,512.
- ₹ format: `invRupee` in invitation-pages.js (the rupee sign, a dot, no space) is used on pages 3, 11 and 12 only. Expense rows keep numbers and the sign is added
  at print time (a sum must never read a printed string back).
- Donor order (owner, 12 Dec: "match the proof"): amount, then receipt number (numeric). Thirupani stays amount then name (D2); fund collections
  stay amount then name. The proof's order is the designer's hand grouping (600/601/610 together, 501/500/502/510 mixed), so only 49 of 132 rows land
  where the proof has them; an exact copy would need a per-row order field in the database (not built, YAGNI).
- The contacts list lives on page 12 now. It has about 0.01in spare before it touches the bottom corner ornaments: any new line on page 12 must be paid for
  by trimming space (see `.inv-sum td`, `.inv-requests p` in invitation.css).
- Verified with a harness in `/tmp/inv/test` (lost on restart): the real scripts and CSS, the 2026 CSV data as the fake database, headless Chrome, print to PDF
  in Normal, WhatsApp and Festive. A page measured while hidden reports 0 for everything: turn `inv-measuring` on first, or the overflow check proves nothing.
- The festival name is written three ways in the proof, on purpose: "தை திருவிழா" (expenses, gifts, page 12 rows), "திருவிழா" (head-tax and donor titles),
  "தைத்திருவிழா" (page 12 sub-heading and the "ஆண்டின்" row). `invFestivalShort` and `invFestivalJoined` derive these from the database name. Amounts keep the thousands comma ("1,200") although the proof has "1200": owner's choice.
- The harness CSVs (`backups/invitation-2026-final/*.csv`) have unquoted commas in the name column (a town after a comma); a plain csv reader cuts the name
  at the first comma and silently drops every town. Glue the extra fields back on. (This hid a clipped row on page 3 for a while.)
- Not verified: real phone, real print, the real database (the harness uses the CSVs).

## 5b. Add Function popup with the function's tabs (13-14 Dec 2026, committed)

- Shared popup: `confirm-dialog.js/css` (`askDialog`, native `<dialog>`, `textContent` only; resolves null on Cancel / Esc / outside click).
- A custom tab IS a Fund Collection (`income_entries.kind = fund:<id>`), so the Dashboard list stays in sync and its money stays out of the function's வரவு.
- A standard tab is code shared by all functions, so switching one off for ONE function is stored in `functions.hidden_income_kinds` (text[]).
  The Dashboard probes the column once (`hiddenKindsColumnExists`); the Accounts page reads `select("*")`, so it copes with the column missing.
- Owner decision (14 Dec): the Accounts page has no x and no "+ New tab"; tabs are chosen only in the Dashboard's Add Function popup. The earlier
  Accounts version (x deleting a tab and its lines, + creating a Fund Collection) was removed.
- SQL lesson: give owner SQL in SHORT lines. One long `alter table ... not null default '{}';` line broke when pasted ("not n" / "ull", error 42601).
- Verified (headless Chrome, fake DB): popup contents, cancel, one-by-one delays, - / + toggling, custom tabs, what Confirm saves, the greyed-out
  case. NOT verified: real Supabase, real phone, reduced-motion on, a short phone screen.

- Add Function popup also edits the tab list (`functions-dashboard/new-function-tabs.js`; rows one below the other, a - / + toggle at the right edge, the
  off row dims with a struck-through name; the - is greyed out until the SQL is run): nothing is saved until Confirm; then the function is inserted
  (with `hidden_income_kinds` for switched-off standard tabs) and the typed tabs are inserted as `fund_collections`. If the second insert fails the status
  says the function was added but the tabs were not. `askDialog` got an `extra(block)` hook for this. Lesson: a `<button>` on the Dashboard inherits a
  44px min-height and a green shadow from style.css `button`, so small buttons must reset both.

## 5d. WhatsApp thumbnail sheet, Rich Festive PDF (20 Dec 2026, pushed)

- WhatsApp shows page 1 of a PDF as the picture of the file, so the Rich Festive PDF now starts with a sheet made for that: 12 x 3.65 in (the booklet pages are 9 x 12 in
  portrait; Chrome prints mixed sizes with a named `@page inv-thumb`). WhatsApp shows ONLY a wide strip (about 3.3 to 1, 660 x 200 px in the chat) from the TOP of page 1: our first try,
  12 x 8, was cut after the first title line (owner's screenshot, 20 Dec). So the sheet is exactly that strip; nothing on it can be cropped.
- Layout (owner's choices, 20 Dec): the Amman arch on the LEFT; ONE text column on the RIGHT, one row under the other: "உ" with a thin double gold line close under it (CSS `::after`, pulled up
  with a negative margin), the title "ஸ்ரீ வீரமாத்தி அம்மன் துணை" on ONE line, the gold scroll divider, the badge "{festival} {year}", then the one word "அழைப்பிதழ்". ALL the text has ONE size,
  `--th-size` (29pt) at the top of invitation-thumb.css; the one-line title is the widest piece (about 7.3 in) and sets the limit (30pt runs out of the column). The frame is four plain gold
  lines that start exactly at the corner flowers (no box): corner-gold.png (214 x 220 px) has a line end (6 px stub, 57 px from the top, on the right) and a curl (centre 45 px from the left,
  at the bottom), and the top and left lines leave from those two points, so the numbers in invitation-thumb.css come from the picture. (A box frame with the flowers floating inside it looked
  "not connected"; flowers on the box lines looked "overlapped".) Removed on purpose, do not re-add: "குல தெய்வ வழிபாடு", both wishes, the place line. The text and the year come from the function:
  accounts 2026 gives 2027 ("2028" in my first test PDF was only fake data with accounts 2027). Layout check: a screen copy of the CSS (`@media print` swapped for `all`) and a script that
  measures every text box against its column, the frame and the corners. Built by `invThumbPage(f)` (invitation-thumb.js), added only for the "trend" (Rich Festive) print, in front of the booklet's pages.
- Photo: the 1080 x 1457 original (`invitation/amma-hd.jpg`), not the 740 px cover one. It has a WHITE background, so it sits in a cream arched window with `mix-blend-mode: multiply`
  (no cut-out edge). Do not put it on the maroon directly.
- Words are from the owner's cover verse, in INV_TEXT.thumb; no date on it (the computed date is only a starting text, and this sheet is not editable in the preview).
- Verified: the real print flow in headless Chrome gives 8 pages (12 x 3.65 in, then 7 of 9 x 12 in), the Color print is unchanged (7 pages), the photo is embedded at full size, page 2 is the
  normal cover, and the sheet reads at 336 px wide. NOT verified: how WhatsApp itself crops or shows it, a real printer, other browsers' print dialogs.
- Test lessons: Chrome's CLI `--print-to-pdf` is quick; CDP `Page.printToPDF` needs `transferMode: ReturnAsStream` (the base64 reply hung the runner). Re-using a PNG file name
  showed me an OLD picture twice: save each render under a new name and cross-check with `pdftotext`.

## 5e. Page 10 (gifts in kind) as picture cards, Rich Festive only (26 Dec 2026)
- Owner asked for an "ultra design" page 10 like his WhatsApp poster; frame, background and title stay. The same table rows are drawn as cards by
  `invitation-gifts.css` (`body.inv-trend` only; booklet and plain WhatsApp keep the boxed table, and load no picture): number badge, picture,
  maroon ribbon with the item, donors under it; two columns of the SAME width (owner's rule: no full-width cards; if room is short, change the
  height, not the width), 1-12 down the left then 13-24 down the right. The title pill is pulled up to the top of the frame (`margin-top:-0.5in`, between the
  two top flowers); pictures are 0.58 in. (An earlier version had `tr.wide` full-width cards for long donor lists; the owner rejected it.)
- Rich Festive hides the titles Thiru./Thirumathi. (found by regex in `invGiftsPage` -> `span.hon`) and the places (typed as `{, குகை, சேலம்.}` in `INV_TEXT.gifts`
  -> `span.loc`); `invitation-gifts.css` sets both to `display:none`; every other print shows them. A NEW YEAR's text must put each place in `{ }` or it
  shows on the cards (the test lists the 2026 places only). Cards touch each other (no gap, column or row). Text is 8.2 pt. Picture size is capped at 0.74 in by the page (each 0.01 in adds about 0.1 in to the left column, which ends at 11.13 in; the corner scroll starts at about 11.25 in), with card padding 0.02 in and 0.08 in between capsule and names (the left column ends at 11.17 in; the bottom-left corner scroll starts at about 11.25 in; do not go lower): 12 cards per column in 9.4 in; bigger needs 2 pages.
- Pictures: 30 JPEGs in `functions-dashboard/invitation/gifts/` (24 for the 2026 items + 6 spares), made by `scripts/cut-gift-pictures.py` from five
  ChatGPT sheets the owner generated (sheets stay on his Desktop, NOT in the repo). Which picture an item gets: `INV_TEXT.giftPictures` (first matching
  word wins, no match = the gift box). A new gift = one line there (and a new picture if needed).
- Lessons: (1) Chrome puts a JPEG into a PDF as it is but re-packs a transparent WebP/PNG (about 74 KB each): the pictures are JPEGs laid on the card
  cream (`--g-card` #fffaf0, `CARD` in the script; change both together). Page 10 is about 550 KB in the PDF (the plain table page was 360 KB).
  (2) Multi-column with a FIXED height balances badly (a card fell into a 3rd column although room was free): the box height is `auto` for this print.
  (3) An absolutely placed number badge left stray copies at the column bottoms: the badge is a grid item now.
  (4) Content ends about 10.6 in down the page; `tests/invitation-gifts-page.mjs` fails above 11.0 in, so a longer future year is caught.

## 5c. "Ab." (absent) column (19 Dec 2026, committed in `0fb5de7`)

- Meaning (owner): absent for THIS function only, back for the next ones, so no head tax for it. Stored per person per function: `ledger_entries.absent boolean
  not null default false` (`migrate-absent.sql`, run by the owner on 19 Dec; undo file beside it). The global Avoid on the Members page is a different thing
  (never appears, e.g. died) and is unchanged.
- Rules: ticked = head-tax box off (and its receipt icon); paid = Ab. box off and faded; donors have no box; the function lock covers it. An absent person is
  left out of the Accounts banner (expected / need), the தலைக்கட்டு - N count and the unpaid filters, and of the Dashboard's eligible / unpaid / pending / "N of M
  paid" (`absentIdsOf` in function-rules.js, used by `santhaStatus`). An absent person who also paid still counts as paid (cannot happen from the UI). The
  invitation never prints an absent person (`invPayerRows`). The S.No. numbering and the All tab collection strip are unchanged on purpose.
- Position: just before பெயர் (the owner first got it before the head tax, then asked for before the Tamil name). Ledger Sheet widths: 70 / 80 / 44 / 406 / 210 /
  170 / 150 / 120 / 30 = 1280. All tab: four pinned columns (`body.all-pin4`).
- Ticked row look (owner, 19 Dec): the whole row is struck out in red and faded (`tr.row-absent`, absent.css). Only the CONTENT of each cell fades, never the row
  (a translucent row would show what scrolls under the pinned All tab columns; same reason as `.row-avoided`). The Ab. cell stays bright. The strike and fade
  run once on a click (`absent-pop`), a redrawn table shows the settled look. Print is not affected: it builds its own table from the cell values ("Yes").
- Before the SQL: the boxes are faded and disabled, `saveRow` does not send the column, and the Dashboard `fetchLedger` retries without it. So a missing column never
  breaks a save or the Dashboard. (The owner asked "why can't I tick it": that was the SQL not being run yet; the tooltip names the reason.)
- Verified (headless Chrome, fake DB): tick / untick and what is sent, a failed save reverts the box with an error, no-column mode, the paid person's faded box,
  the Cancel and Save and close receipt flows, locked function, both tabs, the unpaid filters, banner and count, print head / row / footer, the Dashboard numbers
  with and without the column, the invitation filter, the pinned name when the All tab scrolls sideways, and the phone layout. NOT verified: the real Supabase, a
  real phone, a real printer. One screenshot showed the receipt header on two lines; four other checks showed one line, same as before, so it was not chased.
- Lesson: `nth-child` counts hidden cells too. A hidden Ab. cell in front of the name would have been `nth-child(3)` and broken the pinned name, so a function
  without head tax has no Ab. cell at all.

## 5e. Mobile view pass (22 Dec 2026, committed in `3813673`, `93852fe`, `0fd0f21`)

- Owner works "mainly for mobile view" now; every item below is phones only (600px and below) and the laptop layout is unchanged. Details and file names:
  HEART_LOGIC.md #17.
- Done: a dropdown replaces the வரவு pills; a draggable sideways scrollbar sits on top of the red footer; only the Tamil name stays pinned on every tab
  (Overview, line tabs, செலவு, தலைக்கட்டு), 210px wide, one shared number (`NAME_PHONE_PX`); S.No no longer pinned on the line tabs (overrides 21 Dec).
- Done, any screen: no delete cross on a completed function (also when the admin has unlocked it). The owner chose that over keeping the cross for unlocked
  functions. Why it was missed first: 2026 was completed but unlocked (no "Locked" badge), and my first rule keyed on locked.
- Done 22 Dec (after the push): swipe on a long name box scrolls the table, not the text (`touch-scroll.css/js`, `v=20261222g`, committed in `93852fe`). Found by a real
  touch drag in headless Chrome (`Input.synthesizeScrollGesture`): the text slid 153px and the table 0 before; 0 and 153 after, on all four tables.
- Done 22 Dec: S23 Ultra report (right columns paint over the pinned name mid-swipe, only rows with long text). Not reproduced in headless Chrome; added `pin-layer.css`
  (`v=20261222h`): own layer for pinned name cells, text boxes below. Details and the test in HEART_LOGIC.md #17. Waiting for the owner to check on the S23.
- Open: dropdown items are about 32px tall (tap target usually 44px), the owner has not answered; the line-tab total label spills over the pinned name
  when scrolled; long Tamil names and a function with the head tax off are not tested on a phone; the page used to open on தலைக்கட்டு; since `59f46bb` it opens on Overview and then remembers the last tab.
- Cache-busters at 22 Dec: dropdown files, all-view.css/js and all-sums.js `20261222a`; ledger-pin, hbar `20261222b`; income.js, income-pin.css, ledger-pin.css
  `20261222c`; function-lock.css/js `20261222e`.
- Lesson: when the owner says "still there", ask for a whole-screen screenshot first. The title badge showed the page was not locked, which no amount of
  re-testing my locked case would have found.

## 5f. Add / Edit popup and receipts (25-29 Dec 2026)

- Add popup (`add-member-popup.js/css`), Edit popup (`edit-member-popup.js`, the pen) and the + (`add-member-fab.js/css`) are committed. 29 Dec, uncommitted: the
  + menu items became `<button data-add>`; `add-member-arrive.js` and the `?add=` handling in `members.js` are gone. The old Ctrl/Cmd/Shift-click that opened
  `members.html?add=` no longer exists.
- Receipts (`4aa8e98`): `receipt-set.js` (which receipts), `receipt-carousel.js/css` (arrows, count, peeks, slide: `RC_SLIDE_MS = 250`, `rcBusy`, `rcMove`, async `rcGo`,
  `rcMakeGhost`, `rcDropGhost`; pictures cached as `item.url`), `amount-words.js`, `receipt-image.js` (layout constants `TEMPLE_TOP = 290`, `ART_TOP = 460`,
  `ART_H = 490`, `ART_TRIM = 30`, `WORDS_GAP = 12`, `BOX_TO_BOTTOM = 240`, `BOX_SIDE = 70`, `AMOUNT_END = "/-"`, `AMOUNT_GAP = 30`; colours in `RECEIPT_COLOURS`).
- 29 Dec, uncommitted: `paintReceiptText(data)` in `receipt.js` is the one place that writes the heading, the sub-line and the number box (used by `showReceipt` and by the
  slide); `rcLock(on)` in `receipt-carousel.js` sets `rcBusy` and the `inert` attribute on `.receipt-actions`; `receipt-fit.js` sets `--receipt-img-h` on the box
  (`window.receiptFit.watch(box)` once, `.fit()` on every show; a MutationObserver and a resize listener re-fit). `receipt.css` keeps the wide-screen value
  `min(46vh, 420px)` and `receipt-carousel.css` uses the same variable.
- Verified (headless Chrome, fake Supabase, a SIMULATION, not a real phone): slide frame by frame at 390 and 1280 (double press ignored, close mid-slide leaves nothing
  locked, no console errors); text switches in the same instant as the press; Print unreachable for 250 ms then reachable; receipt box heights at 360x640, 360x740,
  375x667, 390x844, 430x932 and 1280x800, with and without the red warning lines.
- NOT verified: a real phone or the real database for any of this; the A5 print with the 1618px picture; the keyboard on a real iPhone; a very long amount in words;
  long real Tamil names or addresses; a function with the head tax off; whether a real phone ever shows the "Choose Receipts folder" row (the code says no).
- Known, not fixed: the line-tab total label ("மொத்த நன்கொடை") spills over the pinned name when scrolled sideways; the pinned name cell flashes see-through during the row blink;
  the S23 Ultra overlap (right columns paint over the pinned name mid-swipe in Chrome; not reproducible headless; the owner said "leave it for now"); on the 1280px laptop the
  receipt card scrolls about 50 to 100px when the red lines show (older behaviour, not a phone case).
- Device test, function 2027 (29 Dec, real phone and database): income 35,306 (head tax 4,002; திருப்பணி 15,700; நன்கொடை 8,300; முடி காணிக்கை 804; முந்தைய இருப்பு 6,000; உண்டியல் 500), Land Purchase 40,000 (separate, not in income), expense 2,000, balance 33,306, தலைக்கட்டு 88. Hand-added from the rows; the owner confirmed it matches the Admin page. An earlier "baseline" (income 74,591, 87 members) was NOT for 2027 and was wrong to use. The assistant never saw the Admin page.
  20,000 (separate); தலைக்கட்டு 87; donors 137. Each head-tax scenario adds 7,202 (2,001 + 5,000 + 201) and each donor scenario 5,201.
- Lessons: (1) the Overview is the first page now, so a test driver that clicks the Overview tab first can flip the page the wrong way: check `incomeView` before clicking.
  (2) A reused PNG file name has shown a stale copy in the image viewer; render to a new name. (3) `sips` cropping silently fails here; crop inside Chrome.
  (4) The head-tax receipt icon has no `data-pay-kind`; the payment icons do. (5) The headless Chrome shows the receipt folder row because it has `showDirectoryPicker`;
  hide that row in a phone test.

## 5g. Address Directory (30 Dec 2026, pushed)
- Post Address view option (22 Dec 2026, pushed): button "Show Roll No." (`#ad-show-no`, `aria-pressed`, white = shown) in the bar, visible only in the Post Address view. State `adShowNo` is not remembered: it is shown again each time the preview opens. The Post Address sheets have no heading or date, margins 6 / 6 / 10 mm, tighter entries (`#ad-probe-post` = 281 mm, `#ad-m-post` margin -6mm); the Directory sheets keep 12 / 12 / 16 mm and the heading. Toggling packs only the Post sheets again (`adBuildPostView`), because the number changes how lines wrap.

- **What**: Admin card under Invitation Design; Open shows an A4 sheet with ONE TABLE PER PERSON (first a one-line table, then the owner asked for cards and approved a mockup in `Websites/address-directory-mockup/index.html`, outside the repo); Print / Save as PDF through the browser's dialog, the same way as the Invitation. No PDF library, no font embedding, so Tamil stays on the device font.
- **Owner's decisions**: everyone is listed (தலைக்கட்டு by Roll No. first, then donors D1, D2...); each card = row 1 Roll No. and name, then Home (`people.address`, LEFT) and Postal (`people.postal_address`, RIGHT) side by side (the owner tried them swapped on 30 Dec and asked for the original order back), one row per detail in the Members form's order (Door, Street, Area, Town, City, District, Country, State, Pincode), ALL nine rows on every card that has an address (an empty one shows red, so it cannot vanish; only Town, optional on the Members form too, is left blank when empty), repeats shown as they are; last row `1st - mobile` and `2nd - mobile2`, a person with a Home Address but no Postal Address at all gets ONE merged box "Same as Home Address" over the nine Postal rows (owner request, 22 Dec 2026; first it was the word "Same" in every row, 30 Dec); the same box shows when Postal equals Home in all nine details (trimmed, capitals ignored); one different detail = both columns row by row; no Home = no box; the 2nd mobile number is optional, so without it its cell stays EMPTY (no red marks, no label); anything else missing (empty address cell, missing mobile, no address at all, missing Roll No. or name) is shown as red `?????????????` (13 marks; `????` for a Roll No., its column is narrow), `.ad-none` in address-directory.css (owner request, 30 Dec); Home and Postal always the same width (`table-layout: fixed`); the four corners of each card are rounded (8px; needs `border-collapse: separate`, so each cell draws its own right and bottom line and only the four corner cells carry the radius); a card never splits across A4 pages (about 2 to 3 per page, 60 pages for 150 test cards); phones see one card per row, no sideways swipe. The first version (one line per person, Postal else Home, a phone swipe with Roll No. pinned) was replaced.
- **Why it reads `people` itself**: `data.js` leaves the address columns out to stay small, and reading on Open makes the sheet always current. It is a read only, nothing is written.
- **Print safety**: the overlay is outside `#app` (`style.css` hides everything in `#app` when printing). Print rules sit under `body.ad-printing` and a named `@page ad`, so the Invitation's `@page` is not touched. The Invitation print was NOT re-run after this change.
- **Lessons**: (1) `style.css` gives every table `min-width: 480px`; a table in a new overlay must reset it. (2) Reused PNG names showed a stale picture again (I read an old 360 px image as the new one): always a new file name. (3) Tool calls that load an image must not run in the same batch as the command that writes it.
- **Not verified**: a real phone, a real finger swipe, the real addresses and mobile numbers, a real print dialog. The files in `backups/` (the temple's `address.pdf`, `postal-address-preview.csv`) are private and git-ignored; the sheet does not use them.
- **Data changes the owner ran on the real database (22 Dec 2026; SQL and undo files are in the git-ignored `Invitation and address final source/`)**: (1) `apply-home-same-as-postal.sql` (75 Rolls, backup `backup_home_same_pdf`); (2) `fix-1018-postal-district.sql` (Roll 1018 Postal district = Bangalore, backup `backup_1018_district`); (3) `fill-city-from-town.sql` (an empty City takes the Town, Home and Postal separately; skips a Town with அஞ்சல் / post and addresses with no Town; backup `backup_city_from_town`); (4) `delete-test-rows.sql` (the six test people 1087 testing 1, 1088 Arun, 1089 Testq, 1090 Rahul, D137 nevedha testing, D138 arr; matched by number AND English name, never by mobile; backups `backup_test_people` and `backup_test_people_ledger`). The placeholder mobile used by the test rows (number kept out of this public repo) is also on real people (1022, 1041, D27). Still empty after (3): pincodes, many districts, and the City of 1017, 1026, 1028, 1031, 1044, 1049; they need the families. The backup tables can be dropped once the owner has checked the real directory. **[30 Dec 2026 clean-up: those SQL and undo files were deleted from the Mac; only the Koofr backups keep them. This line stays as the record of what was run.]**
- Test rows check (22 Dec 2026): the owner ran `check-test-rows-gone.sql` on the real database and it showed `test_rows_left = 0`. The backup tables (7, see `drop-backup-tables.sql`) are still there; the owner drops them only after checking the real directory.
- District fill (22 Dec 2026): the owner ran `fill-12-districts.sql` on the real database; the report showed all 12 filled (Bangalore x7, Jabalpur, Pudukkottai, Chandigarh, Raipur, Bhopal), every old district was empty. Backup `backup_district_fill`; undo `fill-12-districts-undo.sql`. Only the Postal Address district changed. 1032's city stays in Tamil (சண்டீகர்) and D60's city is spelled Pudhukottai while its district is Pudukkottai (the app's list spelling). The gap list (`gap-list-for-families.sql`) found 71 people with gaps: 34 pincode only, 13 district only, 19 district+pincode, 1 city only (1044), 4 with no address (1083-1086). Still to fix: 1059 (stray text "(as printed" in the street) and D12 (Thanjavur with district Tiruchirappalli).
- 1059 / D12 fix (22 Dec 2026): the owner ran `fix-1059-d12.sql`; its last report showed `as_printed_left = 0` (the stray " (as printed," is gone from every address, so the script committed). Confirmed with `check-1059-d12.sql`: D12 district is Thanjavur (Home and Postal), 1059's Postal area reads clean ("... அருகில், SV Mill Post"; the Tiruppur district is unchanged). It was Tiruchirappalli before for D12. Backup `backup_1059_d12`; undo `fix-1059-d12-undo.sql`.

## 6. Test tooling

The repeatable checks are in `tests/` (README, "Tests"). The rest is ad hoc and NOT in the repo: scripts used in `/tmp` (lost on restart; rebuild as needed): a fake-Supabase copy of the Accounts page served on a
local port; a script that builds a fake-data copy of the whole project for the Dashboard; CDP scripts that open the
page, click the real buttons, measure and screenshot. Chrome is at
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. In the 29 Dec session the harness was `/tmp/tm/server.mjs` on port 8123 (fake Supabase,
seed URL `http://localhost:8123/function-expenses/index.html?seed=rc`) with small drivers `rc*.mjs`; stop it with `lsof -ti tcp:8123 | xargs kill`. The real dev server
(`python3 function-expenses/_nocache_server.py`, port 8099) is login-gated and talks to the real database: never use it for a test that writes.
**Testing motion:** headless Chrome's `--virtual-time-budget` does NOT run animation frames properly (a `requestAnimationFrame` count-up came out negative and a Chart.js bar
stayed at 0), so a state check there is fine but animation is not. Drive Chrome in real time over the DevTools protocol instead (Node 24 has a built-in `WebSocket`: spawn Chrome with
`--remote-debugging-port`, `Page.navigate`, poll `Runtime.evaluate`; `Emulation.setEmulatedMedia` switches on prefers-reduced-motion).

## 7. Things not to do

- Do not touch the Heart Logic items without the warning and permission.
- Do not rename `income-categories.js` keys.
- Do not suggest a paid WhatsApp messaging service again; the owner declined it.
- Do not store or ask for passwords, and do not touch the owner's database.
- Do not commit without being asked.
- Do not run `migrate-hidden-tabs.sql` or any other SQL for the owner.
- Do not put real names, addresses or phones in the repo, and do not rewrite history without the owner (RULES 7).
- Do not add a second listener for a box that already has an owner (`digits-only.js` owns the receipt-number boxes).
- Invitation page count is driven by row heights: `INV.donorRowH` (0.18in) must match what invitation.css draws for the donor table. A padding page is marked `data-padding="1"`; only the printer booklet keeps them.
- The Word download is HTML saved as `.doc` (no library, no build step). A real `.docx` or an exact copy of the preview is not possible without a library or pictures; the owner chose editable text with a simpler look.
- The invitation preview unit is a page or, in sheet view (`.sheet-view` on `#inv-overlay`), a sheet. `invPageNo` counts units; use `invUnits()`. Printing does not depend on the view.

- Invitation cover (invitation.css, block "cover (page 1)"): all parts are `position: absolute` in inches measured from the proof PDF, not flowed. Font sizes are small on purpose (the proof uses another Tamil font; ours is Noto Sans Tamil). If a cover text is changed, check it still fits via `invFitText`. The frame is off-centre on purpose (0.45 in fold side, 1.0 in outer edge); `body.inv-sharing` centres it.
- Cover garland: `toran.png` is six copies of the proof's 303x93 stencil tile stitched at the proof's offsets (not the old 1111x65 picture). If it is ever redrawn, `toran-maroon.png` (festive) must be rebuilt from it in colour 122,16,32. Images carry `?v=` in `invitation-cover.js` and `invitation-festive.css`; bump it when a picture changes. The side thin lines on the cover are two segments each with a gap for the peacocks (the festive peacock is a separate tinted file, so a white box would not work).

## 5h. Print report (22 Dec 2026, pushed)
- Owner's choices: tick items = Summary figures, Charts, Grand Total, Each tab's totals, The full lists; A4 portrait, as many pages as needed; ticks remembered on this device; button in the header next to Sign out; scope = everything, all years.
- Built from the data, not the tabs (a hidden tab cannot size a chart). The tabs and the print share builders: `overviewChartDefs`, `scoreboardRowHtml`, `compareRows`, `unpaidHtml`, `ledgerTotals`, `materialRowHtml`.
- Lessons: `style.css` makes every `label` a column and every `input` 100% wide and 44px tall, so a new dialog must reset both. `style.css` hides `.col-year` on a phone, so the print sheet forces it back (two functions can share a name). The Unpaid list prints "?" for a person with no Tamil name; that is the screen's own behaviour.
- Tested in simulation only (fake people, 3 fake functions). Not tested: a real phone, the real print dialog, the real 228 people.

## 5i. Pre-launch audit, data cleanup and small changes (23 Dec 2026)
Demo was the next day; go-live is the first week of January. Nothing below touched the real database except SQL the owner ran (I only write files: backup plus undo, syntax-checked, never run by me). The SQL files are in the git-ignored `Invitation and address final source/`. **[30 Dec 2026 clean-up: those SQL and undo files were deleted from the Mac; only the Koofr backups keep them. This line stays as the record of what was run.]**
- **Audit (read-only)**: no secrets (the Supabase key is the publishable kind); 96 commits scanned, no address or phone file pushed; all JS passes the syntax check; all 5 pages load at 360 and 1280; libraries are pinned with integrity hashes; pages are noindex; HTTPS. Database (owner ran `audit-database.sql`): RLS on for all 57 public tables, 12 policies all for signed-in users only, only the two expected logins, money checks clean. See AUDIT_REPORT.md section 8.
- **Open from the audit**: 5 functions are runnable by `anon` (`block_locked_function_edit`, `block_locked_function_rows`, `function_is_locked`, `log_change`, `rls_auto_enable`; low risk). `fix-anon-functions.sql` (+ undo) is written and NOT run. 48+ `backup_*` tables hold real data (RLS on); drop them after the go-live review (`drop-backup-tables.sql`; add `backup_district_fill`, `backup_1059_d12` and today's `backup_link_two_lines`, `backup_link_three_lines`, `backup_donor_lines`, `backup_new_donors`).
- **Receipts**: counter says next = 184, highest used 900; the 651 to 900 numbers are real with no duplicates in the locked 2026 function. The 2027 function was a TEST function and was DELETED on 26 Dec (14 head-tax rows, 14 income lines, 31 expense lines; the receipt counter was not reset). Earlier notes on it (13 head-tax rows; receipt 256 and a hundi test line are leftovers). The real 2027 function is created in January and the owner sets the start number then. Delete the test function with a FRESH script (the old `delete-function-thai-thiruvizha-2027.sql` cannot be reused: its `backup_fn2027_*` tables exist).
- **Post Address sheets**: bottom margin 10 to 8 mm, `#ad-probe-post` 282 mm, `AD_POST_SAFETY = 1` px (Post view only; Directory unchanged). About 1.8 mm gained per sheet; 9 sheets on screen and in the PDF with fake people, tightest footer gap 3 mm. Smaller text (0.78 rem) is the next option if the gap stays large on real data. Printer clipping at 8 mm / 6 mm untested.
- **"No roll no. · Link" button** (`roll-warning.js`): a reminder only, nothing is blocked. Owner decision: hidden only on the பௌர்ணமி / முடி காணிக்கை tab (a lump sum under one common name), in every function: `ROLL_LINK_OFF_KINDS = ["pournami"]`. Tested on a stand-in page (simulation), not a real phone.
- **Rename**: "தலைக்கட்டு விவரம்" is now "உறுப்பினர் விவரம்" (footer button and Members heading; text only; narrower, 86.6 vs 92.1 px at 13.6 px).
- **Data changes the owner ran (23 Dec 2026, 2026 function unlocked for it, then to be locked again)**: (1) added one outside donor to Others (D152; ids go "highest + 1", so gaps are normal); (2) `link-two-thirupani-lines.sql`: the two unlinked திருப்பணி lines linked (one to an existing donor, one to the new D152); (3) `link-three-donation-lines.sql`: three நன்கொடை lines linked after the owner checked the invitation; (4) `add-donors-for-donation-lines.sql`: the remaining 101 named நன்கொடை lines each got a new donor in Others (name exactly as typed, place left inside the name; no address, mobile or Roll No.; a repeated name gives one donor). Result `new_donors = 101, lines_seen = 101, lines_linked = 101`. Donors count on the Members page is now 251. Only the one பௌர்ணமி line stays without a Roll No. (owner's choice). Backups: `backup_link_two_lines`, `backup_link_three_lines`, `backup_donor_lines`, `backup_new_donors`; each script has an undo file and needs 2026 unlocked.
- **People count**: 235 at the audit (149 others and 86 thalaikattu), not 228 as older notes say; now 86 thalaikattu plus 251 donors after today's additions.
- **Follow-ups**: tidy the 101 donor names (move the place into its own column); families' addresses and phones for them; the gap list of 71 people still waits for the families (pincodes, districts); Step 1 CSV exports and Step 2 Supabase Authentication (sign-ups off, anonymous sign-ins off, exactly 2 users, strong passwords) were advised but the owner has not confirmed them.
- **Lessons**: two scripts had type errors (text vs number: caught by me before it was run; `min(uuid)`: failed in the database and rolled back cleanly because of the single transaction). A first-word name match gives many false hits (shared first names), so every link needs the owner's check against the invitation.
- **Not verified**: real phone, real printer, the live pages after the deploy, and whether 2026 was locked again (the owner must do it in Admin, then try an edit and see it refused).
- **2026 calculation audit (23 Dec 2026, `audit-2026-calculations.sql`, owner ran it)**: every rule OK. Head tax 1,03,200 (ticked rows x price); income 4,26,228 (Dashboard way = page 12 = printed booklet); Overview people + lump lines 3,23,028 = all lines; expense lines 3,37,000; Dashboard closing 89,228 = printed closing. The only fault was page 12 counting the temple costs twice (fixed, see section 5a; `?v=20261223a`). The lump lines with no Roll No. are carry-forward 64,722, hundi 15,660 and pournami 64,800 (by design). The script is re-runnable: run it after any data change and read every LOOK.

## 5h. Privacy and security pass (27 Dec 2026)

- **Repo guard** (`tests/no-personal-data.mjs`, no browser): scans every tracked file for a real-looking Indian mobile number (any grouping, with or without +91), a secret key (age private key, private-key block, Supabase secret key, a password in a postgres URL, a login token whose role is not `anon`) and member-list file types (pdf, xlsx, csv, psv, sqlite, age, pem, .env). `invitation-text.js` is allowed by the owner's decision. Made-up numbers must follow the shapes at the top of the file (one repeated digit, 9000000000-style, 9800010001-style, 9876500001-style, 9876543210 and a few more). It never prints a number. Lessons: a first version missed a 6+4 grouping, and a looser one flagged SVG icon paths, so a number must also have a phone-style grouping. Not covered: old history (use a history scanner such as gitleaks) and names or addresses without a number.
- **Audit prompt** for security, privacy and long-term safety of all three sites sits in `audit-prompt/` (git-ignored, with the calculation prompt). Its report must never be committed.
- **WhatsApp sender** (`whatsapp-invitations/`, git-ignored, never on GitHub): sends the one invitation PDF with a personal message through WhatsApp Web, slowly, from a list the owner keeps. It confirms the right chat (the header must show the number) and counts a send only when the new message shows a tick. WhatsApp's terms forbid automation: a ban of the number is a real risk. Its saved login (`browser-profile/`) is a full WhatsApp session: never copy it, and delete it (and unlink the device on the phone) when a campaign ends. Real numbers only in the git-ignored list. No opt-out line in the message (owner, 27 Dec: only known members who gave their number); an optional `do not contact` column in the list is skipped always.
- **Decisions kept**: repo stays public; two shared passwords; the Noticeboard identifies a visitor by mobile number alone; the Noticeboard attempt limit is live.
- **Not verified**: anything on a real phone or in Safari; the owner's GitHub, Supabase, domain and backup-storage settings; the audit prompt itself has not been run yet.
