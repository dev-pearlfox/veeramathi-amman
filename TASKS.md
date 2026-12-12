# Tasks: Sri Veeramathi Amman Thunai

The single backlog. Status as of commit `202c4b8` plus the mobile column and auto-fill (this commit). Context and reasons live in [MEMORY.md](./MEMORY.md); product
intent in [PRD.md](./PRD.md); working rules in [RULES.md](./RULES.md).

Legend: `[x]` done, `[ ]` open. **P1** = do soon, **P2** = worthwhile, **P3** = nice to have. Priorities are the
assistant's judgement, not the owner's; reorder freely. Items marked **(owner)** need a decision or an action only
the owner can take. Items marked **(device)** need a real phone, tablet or laptop.

---

## 00. Add Function confirmation popup with the function's tabs (13-14 Dec; the Dashboard part is pushed, the Accounts part is NOT committed yet)

- [x] Dashboard: Add Function opens a popup with every entered value (name, year, both prices) AND the tabs the function will start with, one below the other
  (a - at each row's right edge switches the tab off and turns into +, which switches it on again; + New tab; `new-function-tabs.js/css`). Edit goes back, Confirm and add saves the function, its hidden tabs and its new Fund Collections.
- [x] Accounts: NO x and NO "+ New tab" there any more (owner decision, 14 Dec). It only shows the tabs chosen on the Dashboard: the standard tabs
  not switched off, plus the Fund Collections; the tabs pop in one by one (`tab-manage.js`, `tab-manage.css`, shared `confirm-dialog.js/css`).
- [x] **P0 (owner)** `functions-dashboard/supabase/migrate-hidden-tabs.sql` was run in Supabase (14 Dec, owner reported Success; the file was rewritten into short lines on 14 Dec: the
  one-line version broke when pasted, "not n / ull"). Until then the - buttons on the standard tabs in the popup are greyed out (new custom tabs work).
- [ ] **P1 (device)** Try the Add Function popup on a real phone; not tested there.
- [ ] Commit the Accounts part (`tab-manage.js/css`, hooks in `income.js`, `function-expenses/index.html`): stage only my parts, others' unpushed edits are in them.
  Until then the Accounts page still shows a tab that was switched off in the popup.

## 0. Invitation booklet 2026 Final proof (12 Dec, NOT committed yet)

Source: `Invitation-softcopy/Veeramathiymman Kula thaiva valipadu_2026_Final.pdf`. The committee head's review sheet and the SQL are in
`backups/invitation-2026-final/` (git-ignored: real names and amounts). Reasons are in MEMORY.md section 5a.

- [x] Database data (86 payers, 132 donors, 16 thirupani, 28 expenses, Pournami, carry-forward, hundi): done and checked with `4-check.sql`.
- [x] Donor / head-tax / thirupani name spellings (`2b`, `2d`, `2e`): done. `2e` was found already applied (no row to fix). `2d` refused to run a second time
  ("backup_final_thirupani already exists"), so it ran earlier; confirmed 12 Dec with `2d-check-counts.sql`: 16 backup rows, 16 thirupani rows, total 85020, all 16 start with "திரு.".
- [x] Code: wording (pages 2, 3, 11, 12), page 10 gifts (24 rows), the ₹ format on pages 3, 11 and 12, contacts moved from page 3 to page 12,
  the income row dropped, the designer credit line, the three temple-cost sub-rows, row/column tweaks so everything fits (verified in headless Chrome).
- [ ] **P1 (owner)** Send `Doubts-and-changes-2026.pdf` to the committee head. Then send the designer the 5 points in its part 4 (page 7 serial 20 twice; page 3
  SM.Ramesh Raja amount touches the bracket; page 11 "thiruvizhaviRku" spelling; page 10 Kamalakannan and Osur spellings).
- [ ] **P1 (owner)** The 4 new head-tax members: fill mobile, address and English name on the Members page, and confirm their towns (read from the proof).
- [ ] **P1** Commit when the owner says so (the 3 changed files in `functions-dashboard/`, plus `index.html` for the cache-busters). Not mine to mix in:
  `function-expenses/app.js`, `index.html`, `members.html`, `style.css`, `entrance.css`.
- [ ] **P2 (device)** Real print and real phone of the new page 12 (corner ornaments vs the contact list is tight: 0.01in spare) and page 3.
- [ ] **P2** Compare the whole app booklet with the 2026 proof, page by page (started 12 Dec): done = donor order (changed, see MEMORY 5a), page 1 (added the small உ above the title), page 2 (two times fixed), page 3 (the long SM.Ramesh Raja row was cut off with an ellipsis: list text 10pt, amount column 0.95in); pages 4 to 9 (all 86 head-tax rows and 132 donors match the proof by serial, receipt and amount; a long name plus town was cut off with an ellipsis, now shrunk to fit one row); festival wording matched to the proof (head-tax and donor titles say "திருவிழா" without "தை", page 12 says "தைத்திருவிழா" in two places, and "ஆண்டுன்" was fixed to "ஆண்டின்"; amounts keep their comma, owner's choice); pages 10 and 11 (gifts and expenses text match the proof; the line-10 spelling "புற்கள்" was already right in the real database (checked 12 Dec: the harness CSV was a stale copy); line 5 "அடார்னர்ஸ்" was fixed in the real database on 12 Dec (owner ran 5-fix-adarners.sql; undo file beside it); all 28 expense lines then read back from the real database and match the proof; the proof's corner ornaments on the gifts page, praying-hands artwork and large appeal on page 11 are designer layout, left to P3); next = a last full read of the whole booklet, then head-tax lists, gifts, expenses.
- [ ] **P3** The app builds 16 pages for 2026 (7 list pages, 3 blank fillers) against the designer's 12. This is REAL, not test data: the donor list holds 41 rows
  a page, so 132 donors need 4 pages. The designer fits 3 by starting donors on the last head-tax page. Fine while the designer's PDF is what is printed
  (owner, 12 Dec). If the app's booklet is ever printed directly: let the donor list start on the head-tax's last page, or tighten the rows to 44 a page.
- [ ] **P3** The proof prints the rupee sign with a space ("₹. 64,722") on page 12's top table and without in the bottom tables. The app uses no space everywhere.
- [ ] **P3** The old "admin poliyamannur@gmail.com" question was never answered (not in the repo).

## 1. Checks on real devices (device)

- [ ] **P1** Donor Roll Nos. (D1, D2 ...) and no repeated name / Roll No. (new, 22 Nov; a mobile number MAY be shared): run `backups/donor-numbers-check.sql` in Supabase (must list nothing; if it lists repeats, fix those people first), then `backups/donor-numbers.sql` (numbers the existing donors D1.. in S.No. order, adds the rules). Undo: `donor-numbers-undo.sql`. Then on the Members page, Donors tab: add a donor (gets the next D number), try a repeated name (must be refused), check the wider table on a real screen. SQL not tested on a real database (no Postgres here).

- [ ] **P1** Fund collections (new, 22 Nov): run `backups/fund-collections.sql` in Supabase once. Then Dashboard > Admin > Fund Collections: add "Land Purchase" to the 2027 function, check its tab on the Accounts page, type a donation, check the Dashboard tile, the Admin list (Rename, Delete only when empty) and the invitation page. Not tested on the real database or a real phone.

Everything below was only tested in headless Chrome with a fake database.

- [ ] **P1** Members page, two addresses: run `backups/add-postal-address.sql` in Supabase once (adds `people.postal_address`), then on a real
  phone and laptop check the nine columns (English Name, Home Address, Postal Address), the two home icons, and the sideways scroll.
- [ ] **P1** தலைக்கட்டு / Others buttons AND family tables: run `backups/add-member-groups.sql` in Supabase FIRST (adds `people.member_group` and
  `people.family_group`, splits the 82 members into the 8 family tables of the 2026 booklet: 15, 17, 9, 1, 4, 4, 7, 25, and restarts S.No. at 1 in each;
  Roll No. is unchanged; the old S.No. list is kept in `backup_people_family_groups`). Then check: the gap between tables on the Members page, the
  "Add to" picker (last table by default, "New table" at the end), adding to Others (no Roll No.), printing, the Accounts order, and the invitation
  pages 4 to 6 against the printed 2026 booklet. Real phone: the one-row buttons + Print. Others are now on Accounts and the Dashboard (22 Nov): listed after the members, never counted as unpaid, on the invitation only if they paid. Check on the real data.
  (Tested only in headless Chrome with fake data so far. Moving a member between tables is not built.)
- [ ] **P1** Filter clear (x) button: on a real phone, type in a column filter (Members, Accounts, Dashboard), confirm the orange / green border and the x
  show, tapping the x empties the box and the list refilters, and the dropdown filters (ஊர், தலைக்கட்டு வரி) do the same.
- [ ] **P1** Receipt settings pill: open it on a real phone, set a number, tick a member, confirm the number lands in
  the receipt field and the row saves to the real database.
- [ ] **P1** Row 1 tap / swipe fix (`#sheet-title { pointer-events: none }` on the வரவு / செலவு view): confirm on a real
  phone that row 1 can be tapped, the date opens, and the sideways swipe works.
- [ ] **P1** Real WhatsApp PDF from **Rich festive**: print to PDF from the Dashboard, open it in WhatsApp on a phone.
  The full-dashboard "Save as PDF" hangs in the headless test; only a small test page exported cleanly.
- [ ] **P2** Receipt WhatsApp share on the tablet; Ctrl+V into WhatsApp Web on the laptop.
- [ ] **P2** Receipt folder: the real `showDirectoryPicker`, and whether Chrome re-asks permission after a reopen
  (tested only with a stand-in).
- [ ] **P2** Tamil text in the receipt picture; real printing of the receipt (A5).
- [ ] **P2** Pinch to zoom in the Invitation preview on iPhone Safari.
- [ ] **P2** Header swipe on the வரவு / செலவு tables.
- [ ] **P3** Tamil file names (`111_தலைக்கட்டு_இரசீது_Ramesh_Kumar.png`) in older tools. Offer English words if a tool
  misreads them.

## 2. Questions for the owner (owner)

- [ ] **P2** Which invitation pages should get the Rich festive look, and should the page size change? Assumed: all
  pages, 9 x 12 in kept.
- [ ] **P2** Ganesha and Murugan on the cover are 1.7 in tall. Bigger?
- [ ] **P2** The originals of the Ganesha and Murugan pictures (2.5 MB each) were removed from the project. Copies are
  in `/tmp/lr/originals/` on the dev machine, which may be cleared. Keep them somewhere permanent?
- [ ] **P2** Fix the same invisible-strip overhang on the தலைக்கட்டு sheet's first row? It is Heart Logic and needs
  fresh permission. Which tab is the "first tab" that works?
- [ ] **P2** Add a duplicate receipt number guard?
- [ ] **P2** Should the other income tabs also say just "மொத்தம்"? (carry-forward, உண்டியல், பௌர்ணமி already do.)
- [ ] **P2** Widths for திருப்பணி நன்கொடை and நன்கொடை: the owner's images did not arrive. Typed numbers please. And was
  பௌர்ணமி / முடி காணிக்கை meant to take the same widths as முந்தைய இருப்பு?
- [ ] **P3** Blue focus ring on a tapped income pill: hide it or make it orange?
- [ ] **P2** Page 10 (gifts in kind): the Tamil transcription needs proofreading. "கிரீடம்" and "ஓசூர்" were changed
  without being asked.
- [ ] **P2** Is "4.31" a typo for 4.30? Are the phone numbers and the Thai 2 date rule for 2027 to 2029 right?
- [ ] **P2** Were the names SQL run and PDF rows 66 and 70 typed in?
- [ ] **P3** Is the green outline on the Invitation edit page wanted? Does pull-to-refresh blocking work on a real
  phone? Does the toolbar wrap acceptably at phone width?
- [ ] **P3** The WhatsApp link preview is cached for the old address (the `?v=2` link works). Nothing to fix in code.
- [ ] **P3** The invitation cover reported a corner overlap at one test width. Not examined.
- [ ] **P3** Real emblem image for the favicon and the two placeholder logos (`functions-dashboard/logo.png`,
  `logo-emblem-only.png`) (AUDIT M2).

## 3. Housekeeping

- [ ] **P2** Donation tabs: mobile auto-fill matches exact names only, and the mobile shows without the space grouping
  (98765 43210) that the Members page uses, because `income.js` re-reads the box after formatting. Check with real
  member names on a real device. If it rarely matches, add suggestions as you type. (device)

- [ ] **P2** `function-expenses/receipt-art.js` has a stale comment naming `invitation/cover-art-color.jpg`, which was
  deleted when the cover was redone. The picture is embedded as a data URL, so nothing breaks. Fix the comment
  (bump `?v=` when doing it).
- [ ] **P2** `function-expenses/amman_2.png` (2.2 MB) is committed but no page uses it. Remove it if it is not wanted.
- [ ] **P3** Cache-buster drift: files carry many different `?v=` values. Harmless, but untidy.
- [ ] **P3** `syncPillsCardCollapse` exists twice (Heart Logic: ask first).
- [ ] **P3** No Content Security Policy. `lang="ta"` is not set on every page.
- [ ] **P3** HEART_LOGIC.md #12 still says "GitHub account to be decided". The repo is `dev-pearlfox/veeramathi-amman`.
- [ ] **P3** The gate motion JS (`blinkGateError`, `playGateSuccess`, the `unlockApp` slide) is now written twice, in `function-expenses/app.js` and `functions-dashboard/app.js`,
  and the gate CSS twice (`entrance.css` in each folder; the colours differ). Left alone on purpose so the working Accounts page was not touched. If a third
  page needs it, move it to one shared file in the root.
- [ ] **P3** Audit leftovers: M8 date-picker keyboard navigation and an optional styled confirm; M3 and M9 only with
  Heart Logic permission, and probably not needed at 82 members.
- [ ] **P3** Members list has no pagination (cap is 1000 rows; 82 members today). Reuse the Dashboard `fetchAll` if the
  list passes about 800.

## 4. Done (recent)


- [x] Dashboard Admin -> Add New Function has a second fixed-price row, முடி காணிக்கை Amount (default 201, digits only), saved with the function as `mudi_kanikai_amount`.
  **`functions-dashboard/supabase/migrate-mudi-kanikai.sql` was run in Supabase (14 Dec, owner reported Success)** (until the column exists, Add Function fails with a clear error; nothing else breaks,
  because the Dashboard's read list in data.js was deliberately NOT extended). Tested with the fake DB: row shows, digits only, the insert carries both amounts, reset gives back 1200 / 201.
  Not done on purpose: nothing READS the new price yet (not in `COLUMNS`, data.js) and the letter's `ரூ.201/-` (invitation-text.js) is still fixed wording. Each is a small follow-up if wanted.
- [x] Dashboard Admin -> "Functions & fixed prices" list has a முடி காணிக்கை Amount column (box + Save per function, digits only). It is read by its own query in admin.js
  (`loadMudiAmounts`), NOT through data.js, so that before the SQL is run the column just shows disabled boxes with a hint and the rest of the Dashboard is untouched. Saving only updates
  `functions.mudi_kanikai_amount` (no paid entries to recalculate, unlike the head tax). Fixed a layout trap on the way: `display:flex` on the price `<td>` pulled it out of the table, so the
  second column dropped under the first. Tested with the fake DB (column present and column missing) and screenshots. NOT tested: real DB, phone.
- [x] Admin page (Dashboard) motion like the Accounts page, in its green: gate arrives softly (no flash for a returning visitor), wrong password pulses the button
  red, right password shows "Success" in green then the gate lifts like a curtain; header and tabs fade in, a shimmer skeleton stands in until the first data
  lands, then the section's blocks rise in step by step; Overview / Explore / Admin slide in from the side of the tab pressed; the tile numbers count up from 0 to their
  value (`countUpNumbers`, widgets.js) while the Chart.js bars grow from zero (they start 0.5s late on the landing so the fade-in does not hide the growth) and Explore's
  percentage bars grow too; all off for reduced motion (the charts too: `prefersReducedMotion` in core.js).
  Hover zoom on the Admin page toned down: the shared `button-zoom.css` (1.18x, made for Accounts, untouched) grew the 380px tabs by 70px and the form buttons by up to 200px.
  Now the page sets its own level in `style.css`: 1.06x for normal buttons, 1.02x for wide ones (tabs, form buttons, print-choice cards, the Sign in button), pressed = half of that.
  Measured with a real mouse over DevTools: growth is now +6 to +22px. Not changed: the Accounts and Members pages.
  On the landing the blocks of the page arrive ONE BY ONE (about 0.25s apart, entrance.css), and each block's numbers and chart start when that block appears
  (`landingDelayMs`, core.js reads the block's animation delay back). If you add or remove a block, check the delay list in entrance.css and `ENTER_LINGER_MS` in app.js.
  Measured in real time: blocks fully in at 0.0, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.9s; the two chart cards' bars started at about 1.0s and 1.3s.
  New `functions-dashboard/entrance.css`; `app.js` (gate, `endLanding`, `playTabSlide`); `index.html` hooks. Tested in headless Chrome with a fake DB and the real
  Chart.js, in real time over the DevTools protocol (charts sized 545x280 after the landing, slides in both directions, none on the same tab; a tile counted 0 to 42,500 in
  about 1.1s and ended on the exact text, a bar waited 0.45s then grew 0 to 191px; with reduced motion all of it was instant); NOT tested on a real phone, with a real sign-in, or by eye in a
  real browser (only screenshots of single moments, not the motion itself).
- [x] Accounts page: the தலைக்கட்டு sheet lists தலைக்கட்டு members only; Others (donors) are not on it (owner, 12 Dec; reverses the 22 Nov decision). One line in
  `entryRows()` (app.js), HEART_LOGIC 9b updated. Tested in headless Chrome with a fake DB (86 heads + 12 donors: 86 rows, no donor, banner 1,200 / 1,03,200); not
  tested on a real phone or print or the real DB. A donor's old ledger row stays in the DB and the Dashboard still counts it; the Accounts banner no longer does.

- [x] Members page: Decisions from the owner. Members are not movable between தலைக்கட்டு and Others; ஊர் renamed Member Origin, then Home Address; Others were hidden on
  Accounts and the Dashboard at first (shown from 22 Nov, see above); Table 1 gets the same orange bar as the other tables (a caption, see HEART_LOGIC 9c).
- [x] Others tab: no Roll No., birth date or Avoid column (narrower table); பெயர் may be empty for Others (`people.name` nullable, HEART_LOGIC 9b).
- [x] Others import: `backups/others-import.sql` was run in Supabase (135 people from the address PDF; `people.name` may now be empty).
  Then `backups/merge-velmurugan.sql` was run: R. VELMURUGAN was listed twice (home and shop address), now ONE row (S.No. 51, shop address), so
  Others has **134** people and S.No. 38 is a gap. Kept as they are on purpose (owner's decision): CLEANCHEM and JAYASHREE EARTH MOVERS stay in Others,
  "M. PRABHAKARAN, M SENTHIL" stays one row, AMUTHA RAJ (S.No. 17) and ராஜி - அமுதா (S.No. 103) stay two rows. `backups/` is not in git (personal data).
- [ ] **P1** Proofread the Tamil names and addresses of the Others people (read by eye from the PDF; review file `backups/others-import-preview.csv`),
  and check the Others tab on a real phone. The undo file for the import is `backups/others-import-undo.sql`.

- [x] Receipt box, WhatsApp / Print / Save image / SMS (`01593ca`).
- [x] Receipt numbering ("Next 107" pill after செலவு), receipt folder, receipt file names (`4962390`).
- [x] Row 1 tap fix on the வரவு / செலவு view (`4962390`).
- [x] உண்டியல் total label "மொத்தம்" (`4962390`).
- [x] Invitation cover with Ganesha and Murugan, grey in the booklet, colour for WhatsApp (`202c4b8`).
- [x] WhatsApp **Rich festive** option (`202c4b8`).
- [x] Invitation preview: pinch to zoom, red "Edit Mode" banner (`c9462fc` to `16b1456`).
- [x] Audit H1, H2, H3 (errors), M1, M4, M5, M6 (see AUDIT_REPORT.md section 2a).
