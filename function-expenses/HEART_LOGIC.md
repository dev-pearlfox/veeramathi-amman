# HEART LOGIC INDEX — function-expenses/

**Applies to:** `index.html`, `members.html`, `style.css`, `app.js`, `members.js`, `shared.js` (and
`income.js`, `expenses.css`, which sit on top of it)

Do not change any of the following without asking first (warn **"Warning: Heart
Logic"** and get explicit permission before touching any of it). Each of these
was arrived at after a real, measured problem — reverting to something that
"looks simpler" reintroduces the original bug. Full reasoning for each lives
as a comment at its actual code location; this file is the index.

---

## 1. `.sticky-top-stack` (style.css)
Header + `.members-filter-card` + `.members-thead-wrap` share ONE sticky
container instead of each being independently sticky. Independent sticky +
JS-measured offsets caused a real two-stage stutter (one piece shrank a frame
before its neighbor's position updated).

## 0. The header stack is ALWAYS in the compact (shrunk) state
Owner decision (permission given): `<body class="is-compact">` is set in `index.html` and `members.html`, and never removed.
There is no scroll-triggered shrink, no expand-on-wheel-up and no scroll freeze any more, so `scroll-compact.js` was deleted.
The `body.is-compact ...` rules in `style.css` (formerly `body.is-scrolled`, same rules, renamed) are the one and only layout.
The scale constants in `app.js`, `members.js` and `shared.js` must still match the `scale()` values in those rules.
Do not add the old scroll listener back: it only existed to toggle this class.

## 0b. The வரவு / செலவு tables copy the members sheet's structure (index.html, expenses.css, income.js)
`#income-thead-wrap` (a `.sheet-thead-wrap` with a `table.sheet`) lives INSIDE `.sticky-top-stack` after `#sheet-thead-wrap`, and the rows live in
`#income-tbody-wrap` (a `.sheet-tbody-wrap`) in `<main>`. Same two-table design as the first tab, same scrollLeft sync (app.js). Do not go
back to one table with a sticky `th`, or to a scrolling box inside the card: neither can pin under the stack while also scrolling sideways.
Both tables get identical literal-px `<col>` widths from `incomeColumnWidths()` in income.js, so header and rows cannot drift apart.
`body.view-income .sticky-top-stack { display: flow-root }` (expenses.css) keeps the title's negative margin (the 0.7 scale collapse) inside the
stack; without it `<main>` began above the stack's bottom edge and the stack painted over the top of these tables.

## 2. `transform:scale()` vs padding/font-size for shrink animations
(header h1, `.members-filter-card` in style.css) — transform is
compositor-only (no forced layout recalc every frame); padding/font-size
transitions do force it, and cost scales with total page size. The table's
own header/filter row is the ONE exception, left on padding/font-size
deliberately — switching it to transform breaks column alignment with
`.members-tbody-wrap`.

## 3. `header h1` uses `transform:scale()`, never font-size (style.css)
Animating font-size on wrapping text causes a discrete (unsmoothable) jump
exactly when it collapses from 2 lines to 1.

## 4. `syncPillsCardCollapse()` measures `card.offsetHeight` directly (members.js)
Not the parent's auto-computed height — a negative margin-bottom on a
width-constrained element doesn't reduce the parent's height correctly
(confirmed on the real page, root cause never fully isolated).

## 5. `.members-thead-wrap` / `.members-tbody-wrap` / `.members-table-card`
carry their own border/radius/shadow directly, no `.card` wrapper (style.css)
— the "no container" spreadsheet look. `overflow:hidden` on both wrappers
(not just `overflow-x`) is what actually rounds the corners, since
border-radius directly on a `<th>`/`<td>` is unreliable under
`border-collapse:collapse`.

## 6. `.sticky-top-inner` uses the exact same max-width:1320px/margin:auto/padding
container `<main>` uses (style.css) — not similar values, the literal same
mechanism, so the pills bar/spreadsheet header structurally can't drift out
of alignment with `.members-table-card`. An earlier version computed width
via `max-width:min(calc(...),1288px)` directly on `.members-thead-wrap` —
verified correct in every automated check across two browser engines, but
intermittently rendered flush-left on a real device, fixed by reload.

## 7. `table.members-table` column widths are literal fixed px
(style.css, already marked HEART LOGIC there) — do not stretch to fill wide
screens. (Now 9 columns, 1566px in total: S.No 70, Roll 76, பெயர் 440, English Name 210, Home Address 190,
Postal Address 190, Mobile 170, பிறந்த தேதி 140, Avoid 80. With the owner's permission the English Name column,
once removed, came back and the Postal Address column was added; Home Address is the old ஊர் column renamed (it was called Member Origin for a while).
The table is drawn 1567px wide (the collapsed outer border adds 1px), so the header frame and the pill row are 1569px (1567 + 2px frame border); at 1568 the table overflowed its frame by 1px and scrolled sideways for nothing. Because that is wider than the usual 1320px container, `members.html`
has `<body class="is-compact page-members">` and `body.page-members main, body.page-members .sticky-top-inner`
are both `max-width: 1601px` (1569 + 2 x 16px padding; kept EQUAL, see #6). Narrower screens scroll the table sideways inside its frame as
before. The nth-child rules were renumbered to match.) A percentage-based stretch version was built and tested, then
explicitly reverted.
On the Donors (Others) tab only (`body.group-others`, set by members.js `renderGroupPills`; the owner chose to shrink the whole table) the
பிறந்த தேதி and Avoid columns are hidden (`display: none`, so nth-child numbers do not shift) and the table is 1346px (the other seven
columns keep their own widths), the header frame and pill row 1349px, the page max-width 1381px. **The Roll No. column is shown on Donors**
(owner's permission, 22 Nov: it holds D1, D2 ...; it used to be hidden and the table was 1270px / 1273px / 1305px). Switching to Donors clears
the birth date filter box (a hidden filter must not silently hide people), and the printout leaves those two columns off.

**Accounts Ledger Sheet gained an English Name column (12 Dec, owner's permission; the owner chose to WIDEN the sheet rather than
split பெயர்).** It is the 4th column, right after பெயர், with its own filter box (`#filter-name-en`) and read-only inputs
(`.f-name-en`; the receipt, note box and filter still read the Tamil `.f-name`). The sheet is now **1280px** (was 1070px): S.No 70,
இரசீது எண் 80, பெயர் 450, English Name 210, Home Address 170, மொபைல் எண் 150, தலைக்கட்டு வரி 120, குறிப்பு 30. Everything that
followed the old number moved together: `--sheet-w` 1073px to 1283px (title, pinned header, filter card, table card, `.expense-card`),
the table's own `width`, `TABLE_PX` in income.js 1070 to 1280, and the two வரவு kinds that were "the sheet's 1070px" in
income-categories.js (their name column 240 to 450). Columns 5 to 8 of the shared `table.sheet nth-child` width rules moved up by
one (Home Address 5, மொபைல் 6, வரி 7, குறிப்பு 8); the members table and the income tables have their own overrides / `<col>`s and
measured the same as before. Nothing reads the ledger's cells by position (only by class), and print reads the columns on screen,
so it includes English Name by itself. The 1320px container (1288px of content) still holds the 1283px sheet; **a window narrower
than about 1315px now scrolls the sheet sideways inside its frame** (it did not at 1073px).
The Accounts Ledger Sheet (`table.sheet:not(.members-table)`, index.html) has the same rule, also
fixed px, now 1280px in total (it was 1070px). Its குறிப்பு column was cut from 170px to 30px (an icon only,
sheet-note.js) and the freed 140px went to பெயர், now 450px, with the owner's permission. Only the
widths changed: the sticky header/filter stack and the scroll shrink animations are untouched. The
filter box for that column was dropped.

**The "Ab." (absent) column (19 Dec, owner-requested after "Warning: Heart Logic"; absent.js, absent.css, `.ledger-sheet` in style.css).** Both ledger
tables of index.html (the sticky header table and the body table) got the class `ledger-sheet` and a new 3rd column, right BEFORE பெயர். Same total width,
**1280px**: S.No 70, இரசீது எண் 80, **Ab. 44**, பெயர் **406** (was 450: the 44px came out of the name), English Name 210, Home Address 170, மொபைல் எண் 150,
தலைக்கட்டு வரி 120, குறிப்பு 30. The widths are the `table.sheet.ledger-sheet ... nth-child(3..9)` rules; the shared `table.sheet nth-child` rules above them
are unchanged, because the members and income tables use them. The longest real name measured 381px in the 406px column (nothing clipped). Header and filter
row got one cell each (an empty filter cell: it is a tick box); print reads the columns on screen, so "Ab." prints by itself ("Yes" or blank, see
print-table.js; the print footer has one more cell). Nothing reads the ledger's cells by position (only by class), so moving the column cost nothing else.
If a name ever clips, take the width from Home Address, not from பெயர்.

**The All tab's footer (19 Dec, owner-requested, all-sums.js).** On the All tab the red footer bar (one row taller, with a "Grand Total = " row under the sums) shows the SUM of each money column (தலைக்கட்டு வரி and one
per payment tab), lined up under its own column and sliding sideways with the table; the word மொத்தம் sits under the மொபைல் எண் column and slides with it; money has a ₹. It replaces the old
one-number strip on that tab only (`body.view-all` hides `.totals-col-line`; the தலைக்கட்டு sheet's Collected / Need line and the other tabs' own strip are
untouched). `updateAllTotal()` (all-view.js) draws it after every tick / redraw, and storePayment (all-payments.js) after a stored payment. The sums ignore the
filters (like the strip before). `#all-sums` is placed over the table frame by `placeAllSums()` (re-measured on scroll, resize, frame size change and the tab slide).

### 7a. The Mobile column holds a country-code button (14 Dec, owner-requested)
The owner asked for a dropdown of all country codes in edit mode on both lists (தலைக்கட்டு and Donors) and in the add row. The column STILL stays 170px.
- The "+91" in front of every number in the member rows and the add row is a real button (`.cc-btn`, country-picker.js / .css), one fixed 46px wide, so it
  never stretches the column and every number starts at the same place. The mobile input there has 6px / 4px side padding so all 10 digits show.
  Do not give `.cc-btn` back the page's global `button` look (16px, shadow, lift): it clipped the last digit.
- The fixed grey "+91" label stays in the FILTER row only (`thead td:nth-child(7)::before`).
- Stored form (nothing in the database changed): India = the plain 10 digits as always; any other country = "+" + code + number ("+971501234567").
  An old "+91..." value still reads as India. country-codes.js has the list (no code starts another, so a stored number splits one way) and
  splitMobile / joinMobile / fullMobile. A number typed with its own "+code" wins over the button.
- The button only opens while the page is unlocked (edit mode). Picking a code in a member row saves at once; in the add row it only waits for the row.
  The add row's click-away save ignores clicks inside `.cc-pop` (9c).
- Validation (shared.js `mobileError`): India exactly 10 digits; other codes 4 up to 15 digits with the code.
- **The 2nd number looks like the first (22 Dec, owner request, "show the second number with its country code, below the first, no '2nd'"; `members.js mobile2Line`, `ccButtonOf`, `country-picker.css`):** the line under the first number has its OWN `.cc-btn` (same 46px button, same look) and the number box, no "2nd" word. It is stored like the first: India = plain 10 digits, another country = "+code..." in `people.mobile2`. Picking a code on it saves `mobile2` (not `mobile`); `ccButtonOf(input)` finds the button that belongs to a box, so the two never mix. The line is still hidden on the locked page for a person with no second number. The Mobile column stays 170px.
- Also reads the new form: receipt.js `receiptPhone`, functions-dashboard/unpaid.js (tel link keeps the +), print-table.js (prints "+971 ..."; India as before).

**Update 27 Dec (owner request "make these three columns as compact as much as possible", permission given):** the table is now **10 columns, 1620px** (S.No **42**, Roll No. **66**, Created **92**, பெயர் 440, English Name 210, Home Address 190, Postal Address 190, Mobile 170, பிறந்த தேதி 140, Avoid 80); drawn 1621px, header frame and pill row **1623px**, page max-width **1655px**. Donors (Others) 1400 / frames 1403 / max-width 1435. The three widths are the real minimums of their contents (Poppins: "ROLL NO." title 61px, the "dd-mm-yyyy" filter hint 78px, a 4-digit S.No 35px), so do not go narrower without making the text smaller. `members-narrow-cols.css` takes the side padding off these three columns (2px), keeps their titles on one line and hides the filter boxes' x (clear) button there; the Created date is 0.8rem (12.8px, like the titles). Printing is unaffected (it reads the cell text).

**Second update 27 Dec (owner request: a T column, the table number, to move a member to another table):** while the தலைக்கட்டு list is being EDITED the table is **11 columns, 1666px** (a **46px T column** after Roll No., `members-t-column.css`; table 1666, frame and pill row 1669, page max-width 1701); locked, and on Donors, T is `display:none` and every width above is exactly as it was (1620 / 1623 / 1655, Donors 1400 / 1403 / 1435). T is the 3rd cell of every row, so every `nth-child` rule from the old 3rd column on moved one to the right (Created is now the 4th, Home Address the 9th, Avoid the 11th); the cells are always in the markup, so the sticky-header maths is unchanged. The orange bars' `colspan` follows (`tableColumns()` in `member-table-move.js`). The green add rows are not drawn while the page is locked. Checked with `tests/members-table-move.mjs` and a before/after measurement of every cell.

## 8. `table.sheet tbody` odd/even row backgrounds are explicit
`var(--surface)` / `var(--surface-2)` (style.css), not left transparent —
the table sits directly on the page background now (no white card behind
it), so transparent showed the page's own faint cream tint instead of white.

## 9. (retired) Members page filter pill
The Members page used to show one "மொத்த குடும்பத் தலைவர்கள் - 82" pill in a
nowrap `.pill-row`. It was not clickable and the page has a single list, so the
owner asked for it to be removed completely (pill, count and its CSS). The
filter card now holds only the Print button. (Later, with the owner's permission, it also holds two list buttons, தலைக்கட்டு and
Others, `#group-pills`, at the left: the card is a flex row, the buttons use the Print button's own 32px height so the card is NOT
taller, and on phones (max-width 480px) they are tightened so all three still share one row. Checked: card 66px / stack height
identical with and without the buttons at 1700, 1280 and 700px.) The `.members-filter-card` scroll
shrink (item on `syncPillsCardCollapse`) still applies to that card. The
`.pill-row` rules on index.html are unchanged. (The வருடம்/விழா rows were later merged by the owner into ONE row of
"function (year)" pills, oldest year first; the shrink scale, `syncSheetFilterCardCollapse` and the sticky stack were left as they were.)

## 9b. Two member lists: தலைக்கட்டு and Others (`people.member_group`)
Roll Number (see shared.js) is given ONLY to தலைக்கட்டு members; an Others member (shown as **Donors**) is inserted with `roll_number: null`, which
`insertPersonRaceSafe` keeps as null (only a MISSING `roll_number` key means "give the next one"). A donor has a Roll No. of its own, **D1, D2 ...**:
the number `people.donor_no` (unique; `backups/donor-numbers.sql`), shown with a "D" by `rollText()` (shared.js) and given by `insertPersonRaceSafe`
(highest + 1, retried only when a NUMBER collided). No two people may share a name or a Roll No.: the database refuses it (`people_name_unique`, `people_name_en_unique` for a person with
no Tamil name, `people_donor_no_unique`) and members.js checks names first for a friendlier message (`findNameOwner`, `personSaveError`).
**Roll numbers were renumbered ONCE, on 26 Dec 2026 (owner's request after "Warning: Heart Logic"):** the first 86 heads (rolls 1001 to 1086) were put in sheet order (family table, then S.No.), so S.No. 16 of table 2 is 1031, not 1083 (56 people got a new number; later members from 1087 and donors D1, D2 ... kept theirs). **From then on a roll NEVER changes, at any cost (owner, 26 Dec):** the database trigger `keep_roll_numbers` (`functions-dashboard/supabase/lock-roll-numbers.sql`, also in `schema.sql`) refuses every UPDATE that changes or empties a person's `roll_number` or `donor_no` once it has one, whoever sends it. Giving a roll to a person who has none is still allowed. The app never sends a roll for an existing person (the Roll No. is plain text on the Members page and the Edit popup does not send it): do not add a box that does. A deliberate renumbering needs the owner's yes AND `alter table people disable trigger keep_roll_numbers` inside its transaction. **A roll is also never given to a second person:** the trigger `never_reuse_roll_numbers` (`functions-dashboard/supabase/never-reuse-roll-numbers.sql`, also in `schema.sql`) remembers the highest roll and the highest donor number ever given (table `roll_high_water`, closed to the pages, not in the nightly backup) and gives a NEW person the next free number, so deleting the person with the highest number can never let the next person take it again. The app already uses the row the database sends back after an insert, so it needed no change. **A roll is stored in TWO places:** `people.roll_number` (a number) and, as TEXT, `income_entries.roll_no` on every donation line (the donation tabs find their person by it, as do the Noticeboard and the Overview). Any future change of a roll MUST change both in one transaction; the 2026 function is locked, so the lock trigger of `income_entries` has to be switched off inside that transaction (`functions-dashboard/supabase/renumber-rolls-3-run.sql` is the pattern: backup tables, a map, temporary numbers because `roll_number` is unique, checks that undo everything on failure). Head-tax ticks (`ledger_entries`) use `person_id` and were not affected.
**A mobile number MAY be shared** (owner's decision, 22 Nov: relatives use one phone; 7 numbers already repeat); there is no BLOCK on it.
**ONE person, ONE list (26 Dec, owner rule after "Warning: Heart Logic"): a member is in தலைக்கட்டு OR Donors, never both.** Two guards, both in `shared.js`: (1) `findNameOwner` now compares names LOOSELY (`looseName`: a Tamil title திரு / திருமதி / செல்வி in front, dots, spaces, commas and dashes are ignored; English titles are NOT stripped, "MS" and "MR" are initials), so "R VELMURUGAN" = "R. VELMURUGAN" and "G.x" = "G. x" are refused when adding AND when editing a name (the database's own unique check stays exact). (2) `otherListTwinQuestion`: when a NEW member or donor has a mobile (either number) or an English name already used by somebody in the OTHER list, a `window.confirm` asks first (Cancel = not added, OK = added: relatives share a phone, names repeat). It is called by `members.js addNewMember` and `add-member-popup.js saveNewMember`, and only when adding, never when editing a number. The older duplicates were found with a read-only SQL query (owner ran it 26 Dec) and are cleaned by hand, nothing is deleted by the page. S.No. is counted inside each list
(`computeNextMemberNo(list, group, family)`). A row without `member_group` (a database that has not run `backups/add-member-groups.sql` yet) counts as தலைக்கட்டு. Roll Number stays
off every function's Ledger Sheet. **Others (donors) are NOT on the Accounts page's தலைக்கட்டு sheet** (owner's decision, 12 Dec; it
reverses the 22 Nov one that listed them after the தலைக்கட்டு members): `entryRows()` in app.js keeps only `isThalaikattu` people, so the sheet,
its பெயர் filter, the தலைக்கட்டு - N count, the totals banner and Print show தலைக்கட்டு members only. A donor still has their own Donors tab on the
Members page, and the Dashboard still counts whatever a donor has paid. Only a தலைக்கட்டு member OWES the head tax: a தலைக்கட்டு member
should pay; an Others member pays only if they wish to. `owesSantha(p, paid)` in the root `function-rules.js` is the one rule
(it uses `isThalaikattu` from `member-order.js`): the Dashboard's `santhaStatus` counts an Others member only once their head-tax box is
ticked, so they never appear in the unpaid list or the pending total. The invitation lists whoever paid (head tax, donation or gift),
so an Others member appears there only after paying; their table starts after the தலைக்கட்டு tables (S.No. counts from 1 again).
On the Members page they have no Roll No., birth date or Avoid column.
**`people.name` (பெயர்) may be empty for an Others member who has an English name** (the 62 people imported from the English pages of
the address PDF have only English names). `name` is nullable, unique when given (NULLs never clash), and the check `people_has_a_name`
needs `name` or `name_en`. **Every member, தலைக்கட்டு too, needs at least ONE of the two names (the பெயர், the English Name, or both)** (12 Dec,
owner's permission; it used to say a thalaikattu member always has a பெயர்). The add row accepts either name box on its own and both are
always typeable; editing a member only refuses emptying the LAST name (members.js `nameWouldVanish`). Use `displayName(p)` (shared.js) wherever a name is shown as text,
and never call `.name.trim()` on a person without `?? ""`. Not movable between தலைக்கட்டு and Others (owner's decision).

## 9c. Family tables inside தலைக்கட்டு (`people.family_group`)
The தலைக்கட்டு list is split into family tables like the printed booklet (2026: 15, 17, 9, 1, 4, 4, 7 and 25 members). Each
member has `family_group` (1, 2, 3 ...) and **S.No. (`member_no`) restarts at 1 inside every table**, so S.No. alone no longer
identifies anyone: Roll No. does. The database keeps `(member_group, coalesce(family_group, 0), member_no)` unique
(`people_family_no_unique`). The ONE sort order is `compareMembers` in the root `member-order.js` (தலைக்கட்டு, then table, then
S.No., then name); the Accounts page, Dashboard, unpaid list and invitation all use it, so do not write a second `member_no` sort.
The Members page stays ONE table: above the first row of each later family table sits an orange strip row
(`tr.family-strip`, one `colspan="9"` cell, "Table 2 - 17 members"; it has no `data-person`, so code that works on member rows
never touches it, and it is never the first row, so the fixed column widths of #7 do not move). **The first table showing gets its
bar as the body table's `<caption id="members-caption">`, NOT as a row**: `table.sheet` is `table-layout: fixed`, which reads the
column widths from the first row, and a full-width first row collapsed every column to about 174px (tested). Never make a bar the
first row. The caption follows the filters (the first table that is showing) and is hidden on Others. **The add row (changed 2026-11-24, Manoj
gave permission to touch #7 and #9c for this):** there is no "Add to" picker any more. The end of EVERY family table has an empty
row. There is still only ONE real add row (`#new-member-row`, all `new-m-*` ids, `addNewMember`, the address popup): `renderAddRows()`
(members.js) puts it at the end of the table `newMemberFamily` names, and every other table end, plus the end of the list (a NEW
table, under an orange `tr.new-table-strip`), gets a look-alike "ghost" (`tr.new-member-ghost`, a clone with no ids and disabled boxes).
Clicking a ghost saves what was typed in the real row first (`activateAddRow`), then the real row takes that spot. Rules that keep
this safe: (a) before `#members-body.innerHTML` is rebuilt the real row is moved back to the `tfoot` (`addRowHome`), or the rebuild
would delete it; (b) on Donors, or when a filter leaves no table showing, the real row stays in the `tfoot` so the table still has a
row to take its widths from; (c) the body's delegated handlers (`cell-input` commit, `change` for Avoid) skip the add row because it
has no `data-person` and its inputs are not `.cell-input`, and the address handler on the body ignores `#new-member-row` (it has its
own listener); (d) printing selects `tr[data-person], tr.family-strip` only, so ghosts and the live row never print; (e) the add rows
paint their green over `var(--surface)` (a bare translucent green shows the grey page behind and looks muddy). Column widths, the
orange bars and the T1, T2 buttons are unchanged. The invitation draws a real gap row (`inv-gap`, `INV.tableGap`) and restarts its own S.No. per table; the page
flow counts that gap, so change both together. Moving a member between tables is not built (not needed yet).

Also on the Members page: the round **T1, T2 ...** buttons (`#table-jump`, members.js `renderTableJump`) are a direct child of `<body>`
on purpose, because a `position: fixed` element inside a `transform: scale()` wrapper would not stay fixed to the screen. A click
scrolls to that table under the sticky header and blinks its rows once.

## 9d. Hover zoom on every button (`../button-zoom.css`)
One shared file, loaded by Accounts, Members and Dashboard. It uses the CSS `scale` property (not `transform`), so it composes with
buttons that already use `transform` and never changes layout, so the sticky/collapse maths of #1 to #6 is not affected. Its
`transition` is `!important` on purpose (older per-button rules set their own shorthand, which would drop `scale`). The T1, T2 ...
buttons are excluded (they have their own zoom in style.css).

**Changed (owner request, direct; "Warning: Heart Logic" given): one standard size for every button.** The zoom is no longer a flat 1.18x. A percentage made a wide
button grow far too much (the receipt's "which number" buttons, 300px wide, grew 54px), so older rules gave each area its own value (1.09 for the tab pills and the receipt
buttons, 1.06 and 1.02 on the Dashboard, 30% on the Login button). Now `../button-zoom.js` gives EVERY button the same growth in pixels (about 8px on its longer side, at most
1.18x for a tiny one): it sets `--button-zoom` on the button when the pointer or the keyboard arrives, and `button-zoom.css` does the scaling and a press of half that growth.
A new button, popup or row gets the standard by being a `<button>`, with no code of its own. **Do not set `--button-zoom` or a hover `scale` on any button again**: it would only
bring back the old per-area values. Still excluded: `.table-jump-btn`. Still off for reduced motion and print. The script must be loaded (after the Supabase config) on every page that loads `button-zoom.css`: Accounts, Members, Dashboard.

## 10. Cache-busting `?v=...` on style.css / shared.js / members.js / app.js / income.js / expenses.css
(both `members.html` and `index.html`, and the dashboard's files in its `index.html`) — browsers repeatedly served a stale
cached copy after a real deploy until a manual hard refresh, which on
`index.html` once surfaced as a much worse symptom than stale styling: a
stale `app.js` referencing an element id that had been renamed in a
restructure silently threw and aborted before the ledger rows ever rendered,
leaving only the static header row visible with no data — **bump the version
string on every future change to any of these files, on both pages, every
time.**

## 11. Libraries are hosted here (`vendor/`) and use SRI (Subresource Integrity) hashes
The Supabase (and Chart.js on the dashboard) script tags load `../vendor/*.js` and have `integrity="sha384-..."`
attributes. This means if the file is ever changed (a bad edit, a damaged copy), the
browser refuses to run it. No page loads code or fonts from another site (27 Dec). If you EVER bump the pinned version (e.g., Supabase
2.116.0 → 2.117.0), you MUST regenerate the hash:

```bash
curl -s https://cdn.jsdelivr.net/npm/@supabase/supabase-js@NEW_VERSION/dist/umd/supabase.min.js -o vendor/supabase-js-NEW_VERSION.umd.min.js
openssl dgst -sha384 -binary vendor/supabase-js-NEW_VERSION.umd.min.js | openssl base64 -A
```

Or use https://www.srihash.org/. Forgetting to update the hash after a version
bump = the page silently fails to load Supabase and nothing works.

## 12. Deployment: one repo, one home
There is ONE repo, `Veeramathiymman-Kula-thaiva-valipadu` locally, `dev-pearlfox/veeramathi-amman` on GitHub. GitHub Pages serves it from `main` at
https://veeramathi.pearlfox.io (see `CNAME`), and it takes about a minute after a push. Both sites (`function-expenses/`
and `functions-dashboard/`) and the shared root files deploy together. After a push, verify by fetching the live URL
directly (e.g. `curl -s https://veeramathi.pearlfox.io/function-expenses/ | grep "v="`), not just by trusting the push.
(An older version of this note described a second mirror repo served at newmantech.in; that no longer applies.)

## 13. The title block's last row: செலவு + the receipt settings pill (app.js, receipt-settings.js, style.css)
Owner decision (permission given): the receipt-settings pill (a round gear and "Next 107", or just "Off" while numbering is off: 30 Dec, `nextReceiptLabel()`) is the last item of `.title-actions`, right after
the செலவு button, built by `settingsPillHtml()` and added in `updateSheetTitle()`. Its look is the last block of `style.css`; it is sized to
match the other pills. It is NOT in the page header any more (an earlier version had a gear next to Logout; that was removed).
The click listener is on `document`, because the title is redrawn often and a listener on the button itself would be lost.

### 13a. The automatic receipt number covers every வரவு line (14 Dec, owner-requested)
The "Next N" counter (receipt-settings.js) was only used by the தலைக்கட்டு வரி tick. Now every money line takes a number the same way:
- When: a line's amount goes from nothing to money AND its இரசீது எண் is empty. income.js (the tabs: the number appears in the box at once) and
  all-payments.js `storePayment` (the All tab boxes: the number is saved with the line).
- Never more than one per line. Changing the amount, or clearing it and typing again, takes no new number. A number the clerk typed or cleared
  stays as it is (the rule looks at the 0 -> money step only, never at every save).
- Old lines that already have money and no number are NOT filled in. No starting number set up = nothing is filled, as before.
- A number whose save failed is given back (`giveBackReceiptNumber`), so the run has no gaps. The counter is per browser (localStorage), so two
  phones/computers keep separate counters: this is the same limit as before and is not solved here.

### 13g. ONE shared receipt counter (14 Dec, owner-requested; receipt-settings.js, functions-dashboard/supabase/migrate-receipt-counter.sql)
- The "Next N" number lives in the database (`receipt_counter`, one row) and is handed out by `take_receipt_number()`, which adds one and returns the old value in ONE statement, so two devices can never get
  the same number. `giveBackReceiptNumber` calls `give_back_receipt_number(n)`, which only moves the counter back when nobody took the next one. The gear box's Save calls `set_receipt_counter(n)` (it changes the number
  for EVERY device); Turn off only stops THIS device (`veeramathi.receiptAutoOff` in localStorage).
- **`takeReceiptNumber()` is async now** (it waits for the database). Callers: `santhaTicked` (app.js: a tick unticked while the number is on its way gives it back, and a second tick that finds the cell
  already numbered gives its own back), `storePayment` (all-payments.js, already async), `autoReceiptNumber` (income.js: the number arrives a moment after the money is typed, then the line is saved again;
  if the clerk typed a number or cleared the money meanwhile it goes back).
- **No signal = the number stays EMPTY** (owner decision): it is never made up, because a made-up number could clash with another device's. The clerk types it; the receipt buttons wait for a number (13a).
- **Not installed yet = the old per-device counter** (`veeramathi.nextReceiptNo`): `counterNotInstalled` recognises a missing table / function (codes 42P01, 42883, PGRST202, PGRST205) as "SQL not run", which is
  different from a network error. Do not remove this fallback until the SQL has been run on the owner's database.
- **WHEN a number is taken (owner, 14 Dec): once the money is typed AND finished** (Enter, or a click outside = the box's `change` event), never on the first digit. A head-tax tick takes it at the tick;
  the All tab's typed boxes (all-payments.js) store the money on their pause WITHOUT a number (`storePayment(..., takeNumber=false)`) and `finishPayBox` takes the number on `change`, in the same
  per-box queue (`payQueues`) so the receipt icon waits for it; only a box that started empty and number-less (`payWantsNumber`) asks, so editing an old paid line takes none, and a tick box (பௌர்ணமி / முடி) still
  takes it at the tick; the income lines (income.js) set `row.wantsNumber` while typing and `autoReceiptNumber` runs on `change`. Money typed and emptied again before finishing takes nothing;
  changing the amount later takes nothing new.
- **The receipt icon waits for a number on its way (14 Dec audit):** clicking the icon right after typing the money also finishes the money box, so the number is only just being asked for. income.js keeps
  `numbersOnTheirWay` (line id -> promise, `incomeNumberSettled`) and receipt-icon.js awaits it before `openReceiptBox`, so the box never opens empty and stays empty. No signal: the promise ends with "" and the box opens
  empty (13a). The All tab's icon already flushed and waited for its saves (`openPaymentReceipt`).
- The pill label comes from `loadSharedCounter()` (first title draw, opening the gear box, the page becoming visible again, after a give-back).

### 13b. முடி காணிக்கை (the பௌர்ணமி / முடி காணிக்கை column of the All tab) is a TICK BOX (14 Dec, owner-requested)
It is a fixed price, so it is ticked like the தலைக்கட்டு வரி: [tick] [price] [receipt icon] (`fixedCellHtml`, all-payments.js; the table of FIXED_PRICE_FIELD lists such tabs).
- The price is `functions.mudi_kanikai_amount` (set on the Dashboard; 201 while empty). Ticking stores ONE line of that price (and takes the next receipt number, 13a) and opens
  the receipt box. Unticking sets the line to 0: the line and its receipt number stay, so ticking again re-uses the number.
- A person with two or more lines in that tab sees a ticked, LOCKED box with the total (change them in the பௌர்ணமி tab). An old single line of another amount (500) shows ticked with
  its real amount and is left alone until someone unticks it.
- The column's filter is the same all / paid / unpaid dropdown as தலைக்கட்டு வரி. The பௌர்ணமி tab itself is unchanged (typed amounts).
- The tick cell reuses the `santha-cell` class: a selector on `.santha-cell` also matches it (add `:not(.pay-flex)` for the head-tax cell only).

### 13c. Changing money that already exists asks first (14 Dec, owner-requested): `money-guard.js`
It only LISTENS (capture phase on `document`); it changes no save logic. What it lets through is exactly what happened before.
- A money box that already holds money (`.f-income[data-field="amount"]` of every income tab and செலவு, `.pay-input` of the All tab) asks when it is ENTERED. Yes: the box opens
  with the whole amount selected (typing replaces it). No: the box is left alone. Leaving the box locks it again (`data-edit-ok` is removed), so every visit asks.
- An already ticked payment (`.f-santha-check` on the sheet and the All tab, `.pay-check`) asks before it is UNTICKED (red popup, focus on No). The tick stays on until Yes; Yes then
  fires a normal `change`, so the page's own untick code runs. Ticking an empty one asks nothing.
- No question for: empty boxes, a new line's first amount, read-only boxes (two or more payments), the receipt number, names, dates. A brand-new line that already holds typed money asks on return.
- Not covered on purpose: deleting a line (it already asks, income.js) and the Dashboard's price boxes (a separate page).

### 13d. The receipt box: Save and close, Cancel (14 Dec, owner-requested; receipt.js, app.js `undoSanthaTick`, all-payments.js `undoPaymentTick`)
- The SMS button is gone (and its text builder). "Not now" is now **Cancel**; **The separate Save image button was removed (owner request 26 Dec; the picture is still filed by WhatsApp, Print and Save and close).** a new **Save and close** files the picture (folder, else Downloads) and closes. It is off while the receipt number is empty, like Print (13a, "No receipt number, no sending").
- Cancel **undoes the payment that opened the box**, only when the box was opened by the tick (`openReceiptBox(tr, undo)`): the head-tax tick (sheet and All tab) is unticked again with the receipt number it had before; the முடி காணிக்கை tick deletes the line it created, or sets an older line back to 0 with its old number. A number the counter handed out goes back to it (`giveBackReceiptNumber`).
- Once WhatsApp, Print or Save and close has been pressed the receipt exists, so the button reads **Close** and keeps the payment. Opened from a receipt icon (an old payment) it also reads Close: never an undo of money that was already there.
- Esc and a click outside the card only close; they never undo (no silent loss of a payment).
- Cancel does not ask the 13c money question: it takes back the tick the clerk just made, and the box said so.
- **WhatsApp opens the chat link on a phone too (14 Dec, owner-requested):** the button copies the picture and opens `https://wa.me/<number>` everywhere. The phone's share sheet is no longer used: WhatsApp's share list only shows SAVED contacts, so a member whose number is not saved on the clerk's phone could not be picked. The chat link works for any number that is on WhatsApp. On a phone the clerk touches and holds the message box and chooses Paste (if the phone refuses the copy, the picture is saved and attached with the + icon). Do not bring `navigator.share` back as the first step.
- **Two mobile numbers: WhatsApp asks which one (18 Dec, owner request after "Warning: Heart Logic"; `receipt-pick.js`, end of `receipt.css`):** a person with a second number (`people.mobile2`) gets a small popup after the WhatsApp button, "Send the receipt to which number?", with the 1st and 2nd number as buttons (Back or Esc closes only the popup). A person with one number never sees it. The second number is offered only when the row's own number is still the member's first number. Rules that must stay: (1) the picked number's button is itself the click that runs `sendReceiptOnWhatsApp(number)`, so the picture copy and the new tab still come first, before any await; (2) `receiptHandedOut` is set inside `sendReceiptOnWhatsApp`, NOT when the WhatsApp button is pressed, so backing out of the popup leaves Cancel able to take the payment back; (3) the popup stops Esc / Tab from reaching the receipt box behind it. The Members page is the only page that shows or edits the second number: a small box under the first number (`.mobile2-line` in `country-picker.css`, `mobile2Line()` in `members.js`), saved like every other cell (10 digits or +code, emptied = NULL, part of Cancel's undo list `EDITABLE_FIELDS`). While the page is locked an empty box is hidden; in edit mode every row shows one. Its CSS must name `table.sheet td` or the page's 48px input rule wins. The Mobile filter matches either number.

- **Typed money opens the receipt box by itself, like a tick (30 Dec, owner request after "Warning: Heart Logic"; all-payments.js `finishPayBox`, receipt-icon.js `offerReceiptForNewMoney`, income.js change handler).**
  When: the FIRST money of a line is finished (Enter or leaving the box = `change`) and its receipt number has been given (13a). Same rule as the number: only a box that started empty
  and number-less. Changing an old amount, or money typed and then cleared, opens nothing; the receipt icon still opens old payments. Both places: the All tab's payment boxes and the
  line tabs' தொகை box (a tab without a receipt icon, செலவு, opens nothing). Cancel takes the money back: the All tab uses `undoPaymentTick` with the line as it was when the typing
  began (`payBefore`); a line tab empties its amount box the way a person would (`input` event), so money-rules.js gives the number back and clears the date. Esc and a click outside only close.
  Tests that type money must close the box (Save and close) before going on.

### 13f. The receipt box safety net (14 Dec, owner-requested audit; receipt.js, receipt-duplicate.js, receipt.css, app.js `revertFailedTick`)
- **A failed save takes a NEW tick back.** `saveRow` now answers true/false (a dead network counts as a failure, with the same "Error saving row" message). When the head-tax tick that opened the box
  did not reach the database, `revertFailedTick` closes the box, unticks, restores the old receipt number and gives the counter number back. It is quiet on purpose (no second save), so the error stays on
  screen. The All tab payments (`all-payments.js`) already did the same.
- **A receipt number is used ONCE, in the WHOLE project (30 Dec, owner decision after "Warning: Heart Logic"; 28 Dec it was blocked inside one function, before that it only warned)** (`receipt-duplicate.js`, `#receipt-dup`, the flag
  `receiptNumberTaken` in receipt.js). The question is asked of the database for EVERY function and year (head tax: `ledger_entries`; every other payment: `income_entries`); a holder in another function is named with that
  function and year, e.g. "Name (தை திருவிழா - 2026)". The line's own row is left out (`data-person` / `data-id`, own function only). Two places enforce it:
  1. **The receipt box.** When it opens, and 400 ms after the number is typed, it asks. If another line has the number, the names show under the picture and WhatsApp, Print receipt, Save and close and Add to A4 sheet stay OFF
     (`syncReceiptActions`, receipt-sheet.js) until the number is changed. There is no "save anyway". From the moment a number is typed until the check answers, the same four are held off too, so nothing slips out in between;
     a late answer for an old number is thrown away (`receiptDupAsk`).
  2. **The three places that WRITE a typed number** (`saveRow` in app.js for the head-tax cell, `saveIncome` in income.js for every income tab, `savePayReceipt` in all-payments.js for a number typed in the box on the All tab) call
     `receiptWriteClash` first. A taken number is LEFT OUT of that save (`delete payload.receipt_no`; the rest of the line still saves) and the red message "Receipt number N is already used by ... It was NOT saved" shows.
     The cell is put back to the number the line really has (`refuseTypedNumber`): at once when the clerk is not typing in it, otherwise when the clerk leaves it, so "10" on the way to "101" is not wiped.
  **Numbers already stored are never disturbed:** a number equal to the one the line already has in the database (`savedReceipt` / the ledger entry) is never asked about, so the 2026 numbers stay exactly as they are even if two of
  them should happen to be equal. A check that FAILS (offline) blocks nothing. NOT covered: a number the counter hands out (13a) is written as before (a wrong start number is caught by the box, which blocks every send until the
  number is changed), and the All tab's "file every receipt" (`saveOtherReceipts`). The database itself has no unique rule (a later, optional step: first check 2026 for repeats). Tests: `tests/receipt-unique-everywhere.mjs` (the real page
  on a fake database: head-tax cell, donation line, receipt box, old numbers untouched), `tests/receipt-duplicate-block.mjs`, `tests/receipt-all-duplicate.mjs`.
- **Focus.** The box is modal, so Tab / Shift+Tab go round its own controls (`keepFocusInReceiptBox`), and closing it hands the focus back to the control that opened it (`receiptOpener`).
- **Phone layout.** `.receipt-actions` is `position: sticky; bottom: -14px` (cancelling the card's bottom padding) so Cancel is never below the screen; the small note sits ABOVE the buttons (a note after a
  sticky bar was hidden behind it); the Downloads / folder sentence wraps and its button drops below it.

### 13e. Enter finishes a cell (14 Dec, owner-requested; enter-commit.js)
On the Accounts page, Enter in a data cell (any text / number / date box in a table body) leaves the box exactly like clicking outside it: the cursor leaves, what was typed is saved by the existing save-on-leave code, and a money box locks again (13c). It only calls `blur()`, it saves nothing itself.
Left alone: the filter boxes (header), ticks and buttons, read-only cells, notes (Enter is a new line), an Enter the name list already used to pick a name (`defaultPrevented`), and an Enter that only confirms a Tamil word being typed (`isComposing`). The Members page does the same in members.js. Do not add a second Enter handler for these cells.

### 13h. The receipt box with several receipts, and the picture's height (26-29 Dec; receipt-carousel.js/.css, receipt-fit.js, receipt.js, receipt.css)
- The box can hold ONE person's several receipts (`receipt-set.js`): arrows, "2 / 4", faded neighbours (a fifth of each shows since 30 Dec, owner request; was a tenth: the CSS divisor 1.4 and the 80% move in receipt-carousel.css go together), a 250 ms slide. It is optional: `receipt.js` calls `window.receiptCarousel?.` and `window.receiptFit?.`, so the box works without both files.
- While a slide runs the heading, count and number box already show the NEW receipt (`paintReceiptText` in receipt.js, called by `rcGo`) and `.receipt-actions` is `inert` (`rcLock`), because WhatsApp, Print and Save still act on the old receipt until the slide lands. Do not unlock the buttons earlier, and do not redraw the picture mid-slide.
- The picture's height is ONE variable, `--receipt-img-h`, used by `.receipt-preview img` (receipt.css) and the carousel's picture and peeks (receipt-carousel.css). Wide screens use the CSS value `min(46vh, 420px)`. On a phone (max-width 600px) `receipt-fit.js` sets it on `.receipt-box` as the MEASURED room left (never under 200px, never over 46% of the screen or 420px) and a MutationObserver re-fits when the red lines or the folder row change. Never set the picture's height anywhere else, and never replace the measurement with a fixed `calc(100vh - N)`: that was tried first and made the picture small for people with no warning lines.

- Compact receipt window (owner request 30 Dec; `receipt-compact.css`, 601px and wider only): only the space AROUND the picture is trimmed (smaller paddings and gaps, the number box on the label's row, the four buttons on one row). The card stays 460px wide and its SIDE paddings (18px card, 8px frame) stay, because the picture's width limit comes from them: the picture must measure exactly the same as without the file (checked at 1280, 1024, 768, 620). Phones are untouched (receipt-phone.css and receipt-fit.js own them; a room saved there would grow the picture).

- Two columns on desktop and tablet (owner request 26 Dec; `receipt-wide.css`, loaded AFTER `receipt-compact.css`, so on the same selectors it wins): from 601px wide AND 520px tall the `.receipt-main` card is a grid: the receipt picture on the LEFT, the options panel (who it is for, receipt number, warnings, buttons) on the RIGHT. A phone (600px and below) and a short landscape phone keep the single stacked column of `receipt.css` / `receipt-phone.css` / `receipt-compact.css`. The owner confirmed a tablet keeps two sections. Nothing is added to or taken out of the box, the same elements are only placed differently, so `receipt.js`, `receipt-carousel.js`, `receipt-sheet.js` and `receipt-fit.js` work as before. The picture height is still the ONE variable `--receipt-img-h`: `receipt-wide.css` sets it for this layout from the screen's height and what the width leaves after the side panel (`--side-w`, 340px on a desktop, down to 240px at 601px wide). Where this note and the compact bullet above disagree about the card being 460px wide, THIS one wins on a screen that matches the two limits. The 600/601px width line is the same one used by `receipt-compact.css` (601px) and `receipt-fit.js` (`RF_PHONE`, max-width 600px): move it in all three or in none. The 520px height limit lives only in `receipt-wide.css`.

## 14. `#sheet-title` ignores taps on its empty strip, in EVERY view (expenses.css; the தலைக்கட்டு sheet joined on 28 Dec, owner permission)
Owner decision (permission given): `body.view-income #sheet-title { pointer-events: none; }`, with `:is(button, a, input, select)` inside it
switched back on. The title box overhangs the first table row; without this it swallowed taps and swipes meant for row 1 (and kept the date
from opening on touch). The rule used to be `body.view-income` only; since 28 Dec it holds for the தலைக்கட்டு sheet too (`#sheet-title { pointer-events: none }`, its buttons switched back on). `tests/sheet-title-overhang.mjs`.

## 15. The All tab: every person in one table (all-view.js, all-controls.js, all-view.css; hooks in app.js, income.js, sheet-note.js)
Owner decision (permission given for the small hooks in `app.js`): a button **All** is the first of the வரவு buttons (before தலைக்கட்டு). It is
a view key (`ALL_VIEW = "all"`) of the same engine as the வரவு tabs (`income.js` `incomeView`), so the tab highlight and slide are the existing ones,
and it draws into the same `#income-head` / `#income-body`. The people and the head tax come from `people` and `ledgerEntries` (nothing fetched for them); the payment columns (below) are fetched.
- **The தலைக்கட்டு ledger sheet is NOT changed** and still lists தலைக்கட்டு members only (the 12 Dec rule). The All tab is a separate table.
- The hooks in `app.js`: `allButtonHtml()` in `updateSheetTitle()`; `renderAllView()` after the ledger reloads; and the ticked-box code moved out of the
  `#sheet-body` listener into `santhaTicked(checkbox)` so the All tab calls the same code (receipt number, save, receipt box). `income.js` sets
  `body.view-all` and calls `renderAllView()` instead of loading income. Nothing in `rowValues` / `saveRow` / `scheduleSave` changed.
- The All rows reuse the sheet's classes (`.f-receipt`, `.f-santha-check`, `.santha-amount`, `.f-paid`, the note button), because `saveRow` reads
  them. **Donors get a hidden, disabled `.f-santha-check`** (no visible head-tax box: they do not pay it) so that `saveRow` still works for their
  receipt number and note, and keeps whatever head-tax value was already saved.
- **No receipt-number column** on the All tab (owner decision): each row keeps a hidden `.f-receipt` (inside the S.No cell) that the receipt box
  writes and the row saves as before. Do not remove it: `saveRow` and the receipt box need it. The receipt icon beside the head tax (receipt-icon.js)
  opens the same box.
- People's details are read-only here, **addresses included (owner decision, 14 Dec): no home icons, no address popup**; Home Address and Postal Address are plain read-only text. The
  the last column's pen (Edit) button opens the Edit popup (sheet-note.js, edit-member-popup.js; owner request 26 Dec, it was the note icon: the note is now one box in that popup). The address is edited on the Members page; `member-address.js/.css` are no longer loaded by the Accounts page (`address-data.js`
  stays: it gives `addrPlaceText` for the Postal Address text).
- **No adding of people on the All tab (owner decision, 14 Dec, reverses the earlier add rows):** there is no add row at the end of தலைக்கட்டு or of Donors, no `all-members.js` (the
  file is now `all-controls.js`: only the tick and the receipt number). A person is added on the Members page (HEART_LOGIC 9c). Do not bring an add row back here.
- **Header filters (13 Dec, owner request, permission given):** `#income-head` holds a second row, `tr.filter-row.all-filter-row`, one box per column Phones (screen 600px or narrower, 18 Dec, owner approved): the filter boxes' text is 16px and 26px tall (it was 11.5px and 19px), because an iPhone zooms the page into any box under 16px; the placeholder words are smaller (13px, 11px in the narrow S.No. box) so they still fit. Desktop is unchanged.
  (a dropdown for தலைக்கட்டு வரி). ONE set of boxes filters BOTH parts, so தலைக்கட்டு and Donors read as one continuous table. A person stays when they
  match every box; the bars count what is showing and a table with no rows left loses its bar; the bottom total ignores the filters.
  The filter row is built once per visit (a redraw on each key would drop the cursor); the typed values live in `allFilters` (all-view.js) and survive
  a visit to another tab. Only the content of `#income-head` changed: no sticky CSS, scale constant or offset code was touched.
  `filter-clear.js` gained `window.attachFilterClear(root)` (additive) so boxes drawn after load get the x and the highlighted border.
- **No பிறந்த தேதி and no Avoid column** (owner decision, 14 Dec): neither is shown, filtered or typed on the All tab (set them on the Members page). A person marked
  Avoid still shows as a faded row (`row-avoided`). Columns today (13 + payment tabs): S.No, Roll No.,
  பெயர், English Name, Home Address, Postal Address, மொபைல் எண், தலைக்கட்டு வரி, one column per person tab, குறிப்பு.
- **Payment columns (14 Dec, owner request; `all-payments.js`, SQL `functions-dashboard/supabase/migrate-roll-no.sql`):** one amount column per person tab (those whose
  `columns` have `roll`: திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை and every open fund tab; `allCols()` is a function because the tabs change). A tab line belongs to a
  person when `income_entries.roll_no` equals their `rollText()` (matched by roll number, not name). Both ways: the All tab fetches the function's lines each time it
  opens (after `flushIncomeSaves()` / `flushPaySaves()` and `whenSavesDone()` so a line typed a moment ago is stored first); a box typed here updates that person's
  single line, or creates one (roll, name, English name, mobile filled), and marks `incomeLoadedFor = null` so the tab re-reads. Two or more lines: the box shows the
  total, is read-only and tinted (change them in the tab). Clearing a box sets the amount to 0, never deletes. Saves for one box are queued (`payQueues`) so a second
  save never creates a twin. A person with no Roll No. gets empty cells. The tabs got a `Roll No.` column (`PERSON_COLUMNS`) and the name list fills it. The
  boxes are disabled until the fetch has finished. `income.js` now waits for `whenSavesDone()` (shared.js) before reading its lines. The தலைக்கட்டு வரி is untouched.
- **Receipt icon in the payment cells (14 Dec, owner request; all-payments.js, receipt-icon.js hooks):** each payment box has the receipt icon at its right (`.pay-flex`, `data-pay-kind`).
  It is on when the person has exactly ONE line in that tab with an amount; two or more lines (the box shows a total) or no money keep it faded. A click first stores what was typed
  (`flushPaySaves` + the box's queue), then opens `openReceiptBox` on a detached `<tr data-id data-pay-kind>` built by `payReceiptRow` (the `.f-income` inputs receipt.js reads;
  receipt.js itself is untouched). The receipt number typed in the box is saved on that line (`income_entries.receipt_no`, `savePayReceipt`), so it also shows in the tab.
  `receipt-icon.js` got three one-line hooks: `receiptIconButton(on, who, extraAttrs)`, `setReceiptIcon`, and `incomeReceiptDetails` names the tab from `data-pay-kind`; its click handler
  skips `[data-pay-kind]` buttons. **`renderAllView` sets `incomeLoadedFor = null`**: without it, tab -> All -> the same tab left the All table on screen under that tab's name.
- **The receipt banner has the full address on two lines (27 Dec, owner request after "Warning: Heart Logic", picture approved by the owner; `receipt-image.js`, `RECEIPT_RULES.md` rule 2):** `பங்களா தோட்டம், காமராஜர் நகர், கோட்டமேட்டுப்பட்டி,` / `ஒமலூர், சேலம் மாவட்டம் - 636455.` in 22px (`templeAddress`). The banner is 28px taller (`BANNER_EXTRA`) and the Amma 28px shorter, so the receipt is still 840 x 1173. The design lock was re-saved for this.
- **A donation receipt prints the person's NAME, address and MOBILE from Members (27 Dec, owner request after "Warning: Heart Logic"; `receipt-icon.js` `incomePersonOf`):** the head-tax receipt always printed `people.place`; a donation line (`income_entries`) has no address of its own, so its receipt printed an empty address row. Now `incomeReceiptDetails` takes the name (`displayName`: Tamil, else English) and the place of the person the line belongs to: a donation tab row by the line's Roll No. (the same trimmed, lower-case match the All tab uses, `payRollKey`), the All tab's payment row by `data-person`. No Roll No. or no such person: the line's own typed name is kept and the address stays empty, as before. Only the printed TEXT changed, not the receipt design (`tests/donation-receipt-address.mjs`; the design lock is unchanged). Members holds THE standard name: a name corrected there shows on the next donation receipt too (the text copy on the line, `income_entries.name`, is only the fallback). The mobile follows the same rule (owner request 27 Dec, "of course"): `people.mobile`, and only when Members has none the phone typed on the line; so the WhatsApp number is the person's, and `receipt-pick.js receiptSecondMobile` finds the person the same way (`incomePersonOf`, by Roll No., else by name as before) to offer the second number.
- **A head-tax receipt prints the day the box was ticked (27 Dec, owner request after "Warning: Heart Logic"; `paid-date.js`, `ledger_entries.paid_on`, `supabase/migrate-paid-date.sql`):** the receipt used to print TODAY, so an old receipt opened later showed the wrong day. Now `santhaTicked` calls `notePaidTick` (a tick is a new payment: today; an untick clears the day, the date follows the money like the receipt number), `saveRow` sends `paid_on` (`paidOnForSave`), and `receiptDetails` prints `paidDateText(tr.dataset.person) || today`. A ticked row with no saved day keeps no day and its receipt prints today, as before; saving a remark never invents one. The page asks the database for the column first (`paidDateColumnExists`, like `absent.js`) and sends nothing until the SQL has been run. All 2026 head taxes were set to 15 January 2026 by `migrate-paid-date-2026.sql` (owner's standard day; it switches the lock rule off inside one transaction and on again). The Admin Receipt View (`receipt-view.js rvLedger`) prints the same day, else the row's created day as before. Donation lines already had their own date (`income_entries.received_on`). Receipt pixels unchanged. Test: `tests/paid-date.mjs`. (28 Dec: the owner moved the 2026 standard day from 15 to 16 January, for every 2026 receipt, head taxes and donation lines; data only, `supabase/migrate-paid-date-2026-16jan.sql`.)
- **No receipt number, no sending (14 Dec, owner request; receipt.js `syncReceiptActions`):** in the receipt box WhatsApp, Print receipt and Save and close are disabled while the இரசீது எண் box is empty
  (WhatsApp also still needs a usable mobile). The status line says why, the cursor starts in the number box, and typing a number turns the buttons on (clearing it turns them off).
  `keepReceiptCopy` also saves nothing without a number (the folder-choose button goes through it). One box serves the sheet, the All tab, the income tabs and the payment icons, so the rule holds everywhere.
- **Ab. moved one step left (26 Dec, owner request, "permission granted" after "Warning: Heart Logic"; all-view.js, all-sums.js, all-view.css):** the Overview order is now S.No, **Ab.**, Roll No., பெயர் (was S.No, Roll No., Ab., பெயர்). The name is still the 4th pinned column, so the pinned offsets (`--all-pin-1/2/3`, made from the widths in order) and the sticky rules needed no change. What did change: `ALL_COLS_BEFORE_PAY` and the row template (Ab. cell before the Roll No. cell); the `all-pin4` test and the footer's `pinnedCount` now read `columns[1]` (not `[2]`); the Roll No. padding / filter rules in all-view.css are the 3rd cell with Ab. (`body.all-pin4`) and the 2nd without it. A function with the head tax off still has no Ab. cell.
- **[Phone part replaced 22 Dec, see #17: only the name is pinned on a phone] Four pinned columns when Ab. is shown (19 Dec; all-view.js `renderAllView`, all-view.css, `body.all-pin4`):** Ab. is the 3rd column of the All tab (before
  பெயர்), so பெயர் is the 4th and must stay pinned. `renderAllView` sets `--all-pin-3` and toggles `all-pin4` on the body (true when the 3rd column is Ab.); the
  `all-pin4` rules pin the 4th cell and move the soft edge from the 3rd to the 4th. A function with the head tax switched off has NO Ab. cell at all (not a
  hidden one: a hidden cell would still count as `nth-child(3)`), so it goes back to three pinned columns. At 390px the pinned columns now take 254 of
  342px (was 210), leaving about 88px for the scrolling columns; owner to decide whether to trim.
- **Wide frame and pinned columns (14 Dec, owner request; all-view.css, `--all-pin-1/2` set in `renderAllView`):** on `body.view-all` ONLY, `#income-thead-wrap` and `#income-card` break out of the
  1320px page column: `width: min(--income-w, 100vw - 48px)` with `margin-inline: calc((100% - width) / 2)` (equal negative margins, so the page stays centred and nothing else moves).
  `#sheet-title`, the buttons, the ledger sheet, the செலவு table and the other வரவு tabs keep the 1283px column (#6, #8): do NOT widen them from here. The table is 1727px with
  four payment tabs (S.No is 46px, Roll No. 60px (two-line header, 3px filter padding, filter x hidden), குறிப்பு 56px and the முடி காணிக்கை column 112px (`FIXED_COL_PX`, a tick-box column; the typed-amount columns stay `PAY_COL_PX` 140), all compact on purpose, owner request 14 Dec; Home Address 150 and Postal Address 130 are kept compact on purpose, owner request 14 Dec; the full text is in the box's tooltip), so a 1920px screen shows it whole; narrower windows scroll sideways inside the frame. S.No, Roll No. and பெயர் are `position: sticky` (header, filter row, people
  and add rows; not the colspan bars) with solid backgrounds; dividers are inset box-shadows (collapsed borders do not travel with a sticky cell). The "Table N" / Donors labels are
  `.all-bar-label` (sticky, centred in the visible part). **An avoided person fades the CONTENT of each cell (`td > *`), never the row** (a translucent row lets cell borders and
  button shadows show through the pinned cells); plain cell text is therefore inside a `<span>`.
- **[Width replaced 22 Dec, see #17: 210px, not 104px] Phone widths of the All tab (14 Dec audit, owner-approved after "Warning: Heart Logic"; all-view.js `ALL_NAME_PHONE_PX`, `allOnPhone`, all-view.css):** at 600px wide or less the பெயர் column is 104px
  instead of 220px (its box has 6px side padding and cuts a long name with an ellipsis). At 390px the three pinned columns had taken 326 of the 340px frame, so no payment column could be seen; now about
  130px (100px at 360px) of the scrolling columns show next to them. Header and body still share the same px (both come from `allCols()`); crossing 600px (a rotated phone) calls `renderAllView()` again, which
  also recomputes `--all-pin-1/2`. Desktop widths are unchanged. Not done: the scrolling columns still start with English Name, Home Address and Postal Address, so the payments are several swipes away on a phone.
- `table.sheet.income-table tbody tr.all-strip > td` is long on purpose: the zebra/hover rules of #8 are more specific than a short selector.

## 16. The வரவு tab row: no closing or adding here (tab-manage.js, tab-manage.css; hooks in income.js)

- **Owner decision (14 Dec): the Accounts page has NO x on a tab and NO "+ New tab" button.** They were added on 13 Dec (an x laid over each closable pill, a dashed
  "+ New tab" ending the வரவு group, closing = delete the tab's lines, adding = insert a `fund_collections` row) and removed again; nothing of that code is left
  (`tab-wrap`, `tab-close`, `tab-add`, `closeTab`, `addTab`, are gone. The popup files `confirm-dialog.*` ARE loaded again since 14 Dec, but only for the money question of `money-guard.js` (see 13c), nothing to do with tabs).
  A function's tabs are now chosen on the Dashboard (the new-function popup, Fund Collections); this page only shows the result. The "+ புதிய வரி" button that adds a LINE
  inside a tab is a different thing and stays.
- Kept: `visibleIncomeKinds()` / `hiddenKindsOf()`. A standard tab listed in `functions.hidden_income_kinds` (written by the Dashboard's new-function popup) is not shown, and a
  view that points at it is left (`syncIncomeView`). Fund collections of the function show after the standard tabs.
- Kept: the pop-in. Each tab fades up one after another when a function is first shown or picked (`playTabsEntrance`, `opacity` + `translate` only, `backwards` fill, so it never
  changes layout and never overrides hover or the open-tab colour). The title row is rebuilt on every save, so it does not replay on every redraw.
- No sticky rule, scale constant, collapse or offset code was touched by this section, before or after.
- **Tab order (14 Dec, owner request; income.js `ENDING_TABS`, `endTabsLast`):** the வரவு row ends with முந்தைய இருப்பு, then உண்டியல், right before செலவு. Only the BUTTON order changed: `INCOME_KINDS` keeps its
  order because the Dashboard's totals and letters read it. Full order: All, தலைக்கட்டு, திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை, Fund collections, முந்தைய இருப்பு, உண்டியல், செலவு, the receipt
  settings pill. To swap the last two, swap the two words in `ENDING_TABS`.

- **A failed save is never silent (18 Dec, owner request after "Warning: Heart Logic"; `save-failures.js`, `save-failures.css`):** the three Accounts save sites report to one list: `saveRow` in `app.js` (key `ledger|function|person`), `saveIncome` in `income.js` (key `line|id`, covers the income and expense lines) and `storePayment` in `all-payments.js` (key `pay|person|kind`). A failed save calls `markSaveFailed(key, retry, tr, error)`: a red banner ("Not saved: N changes", Tamil line, Retry button), the row marked `row-unsaved`, and the browser's "Leave site?" box while anything is unsaved (`beforeunload` in `shared.js`). A save that works, or has nothing left to do, calls `markSaveOk(key)`. Only a NETWORK failure is retried by itself (every 10 s and on the `online` event); a refusal such as "This function is locked" waits for the Retry button. Rules that must stay: (1) `retry` is the site's own save function, which re-reads the row's CURRENT values, so a retry can never write older numbers over newer ones; one key per row, so a newer failure replaces the older one, and a later good save removes it; (2) a new line typed in the All tab keeps ONE id until it is saved (`payLineId`), so a retry after a reply that never arrived updates that line instead of making a twin that doubles the money; (3) `saveIncome` catches a rejected request itself (it used to throw); (4) no payload, no table and no column of any save was changed. Not covered: the receipt-number saves (`giveLineANumber` and the receipt box) still show only their own red message, and the Members page has its own message.
- **The x on an income / expense line asks with the shared `askDialog` (`../confirm-dialog.js`, 18 Dec), not the browser's `confirm()`:** the box names the line and its amount. Cancel has the focus (`danger: true`), Enter / Esc / a tap outside cancels, only the red Remove deletes. A line with nothing typed is removed without asking, as before. The delete itself (`income.js`, the `.income-del` click) is unchanged; it only checks that the row is still there after the box closes.
- **Locked (completed) functions (17 Dec, owner-approved after "Warning: Heart Logic"):** `function-lock.js` + `function-lock.css` switch off every box, tick, select and button of `#sheet-body`, `#income-body`, `#income-foot` and `#income-add` while `functionLocked()` says the picked function is locked: it is completed by itself after 15 January of its year (`LOCK_MONTH`, `LOCK_DAY`), or the admin marked it completed early (Dashboard, Admin, Completed functions), and then `functions.locked` decides, so an unlock stays an unlock. It also makes the receipt number box (`#receipt-no`) read-only, and blocks typing, paste, cut and drop into it. It adds no save logic and changes none; it only sets `disabled` after each draw (MutationObserver) and marks what it switched off with `data-fn-lock`. Receipt and note icons stay on (`sheet-note.js` shows a locked note read-only). The database refuses the writes as well (`functions-dashboard/supabase/migrate-function-lock.sql`).

- **Roll No. hidden on three tabs (17 Dec) - REVERSED 21 Dec (owner request, "unhide the roll number on all present tabs"):** திருப்பணி நன்கொடை, நன்கொடை and பௌர்ணமி / முடி காணிக்கை show the Roll No. column again (`income-categories.js` uses `PERSON_COLUMNS` / `PERSON_COL_WIDTHS` like the fund tabs; `HIDDEN_ROLL_COLUMNS` is gone; the `hidden` flag in income.js stays as a generic option, no kind uses it now). Table width stays the sheet's 1280px. The line's roll number is the link to its person on the Overview tab.

- **A person is in a function only if created on or before its day (20 Dec, owner request; `people.created_at`, `startedBy` in `../function-rules.js`):** `joinedPeople` / `eligiblePeople` keep a person when `created_at` is on or before the END of 16 January of the function's year, Indian time (`FUNCTION_DAY`), or when they already have an entry in that function (recorded money never disappears), or when they have no `created_at`. So anyone created on 01-01-2026 is in Thai Thiruvizha 2026, and a person added in December 2026 is only in 2027 and later. This replaced the earlier `from_year` idea: nothing is stamped when a person is added any more (`insertPersonRaceSafe` is as before), and the `from_year` column and its SQL were dropped from the code. The Dashboard reads `created_at` for people (`COLUMNS.people` in `functions-dashboard/data.js`).

- **Members page: a "Created" column after Roll No. (20 Dec, owner request after "Warning: Heart Logic"; `created-date.js`, `members.js`, `members-print.js`, `style.css`):** the Members table is now **10 columns, 1676px** (narrower since 27 Dec: see #7) (S.No 70, Roll No. 76, **Created 110**, பெயர் 440, English Name 210, Home Address 190, Postal Address 190, Mobile 170, பிறந்த தேதி 140, Avoid 80; item 7 above lists the old 9). Header frame and pill row 1679px, page max-width 1711px. On Donors the 9th and 10th (பிறந்த தேதி, Avoid) are hidden: table 1456px, frames 1459px, max-width 1491px. Created is the 3rd column, so every column after it moved up by ONE in every `members-table` `nth-child` rule, in `members.js` (`tr.children[3]` is the name cell, `colspan="10"` on both orange bars), in `members.html` and in `members-print.js` (Donors leave out columns 9 and 10; a blank line is 10 wide). The date is NOT stored by the page: `people.created_at` is filled by the database (`default now()`) when the person is inserted, and `createdDateText()` shows it as dd-mm-yyyy in Indian time. The column is read-only, has its own filter box (`#filter-created`) and a muted "Auto" in the add row. People who were there before show the day they were first put into the database.

- **A + button on the Accounts page (20 Dec, owner request after "Warning: Heart Logic"; `add-member-fab.js/.css`):** the round `+` sits INSIDE the fixed footer banner (`#totals-banner`) on its top edge (`bottom: 100%` + 14px), so it follows the banner's height everywhere. It shows on EVERY tab (since 25 Dec). A click opens a small menu right above the + (`#add-member-menu`, two plain `<button data-add="thalaikattu|others">` items, closes on outside click, Esc or a second click) and a choice opens the add popup (`add-member-popup.js`). **History:** on 20 Dec the items were links to `members.html?add=thalaikattu` / `?add=others` and `add-member-arrive.js` (`arriveToAddMember()`, called after `loadMembers()`) opened the Members page ready to add; on 25 Dec the menu started opening the popup instead; on 29 Dec (owner said yes, "Warning: Heart Logic" given for the docs) the links, `add-member-arrive.js` and that call were deleted. `members.js` keeps `switchGroup(group)`, shared by the Members pills. A plain `members.html` still starts locked. The shared `confirm-dialog.js` is untouched.
- **Roll No. on the Members page: hidden 20 Dec, SHOWN AGAIN 21 Dec (owner request, "unhide the roll number on all present tabs"):** the `display: none` rule on the 2nd column is gone and the widths are back to the original: table 1676px (Donors 1456px), frames 1679px (1459px), page max-width 1711px (1491px). The Roll No. shows on every tab of the site now (Members both lists, Overview, the line tabs, fund tabs, print).
- **"No roll no. - Link" button and the Overview name (20 Dec, owner request):** the tab once called "All" is now labelled **Overview** (`all-view.js`; the code and CSS keep the names `ALL_VIEW`, `view-all`,
  `data-income="all"`; `functions-dashboard/new-function-tabs.js` shows the same word). The Roll No. is the one link between a payment line and a person (Overview), but it is hidden on the donation tabs.
  `roll-warning.js` (+ `roll-warning.css`) marks a line that has a name, mobile or amount and an empty roll box with `tr.no-roll` and a small red button inside the பெயர் cell (absolute, so no width
  changes; `min-height: 0` cancels the global 44px button height). The button opens a search (`#roll-link`, uses `findSuggestions` from `name-suggest.js`, so the same people); picking a person writes
  ONLY the roll number into the line's hidden roll box (`input` event, income.js stores and saves it). The typed name, mobile and amount stay. Nothing is blocked. A kind with no roll box (expenses) is never
  marked. A new line gets its roll number automatically when the typist picks the person from the name list (`name-suggest.js`). Roll numbers of deleted members may be reused (owner, 20 Dec).
  **No red button on the பௌர்ணமி / முடி காணிக்கை tab (23 Dec, owner: the head collected that money under one common name, not a person):** `ROLL_LINK_OFF_KINDS` in `roll-warning.js` lists the tab keys (`pournami`); on them no line is marked. Other tabs keep the button.
- **Filter row on the line tabs (21 Dec, owner request; `line-filters.js` + `line-filters.css`):** every tab that income.js draws (திருப்பணி, நன்கொடை, பௌர்ணமி, Land purchase, முந்தைய இருப்பு, உண்டியல், செலவு) gets a second header row `tr.line-filter-row` (class `filter-row`, boxes `.filter-input.line-filter[data-lf=field]`), like the தலைக்கட்டு and Overview filters. It only adds a row to `#income-head` and
  hides body rows (`tr.line-hidden`, display none): income.js, its saves, its column widths and the foot total are untouched, so the total still counts every line. Not shown on the Overview (own filters) or தலைக்கட்டு. A fully blank row is never hidden; a filter runs when typed or when the table is drawn, never on a cell edit (the row you type in does not vanish). Boxes are remembered per `function|tab` while the page is open. Zebra stripes use `data-lf-zebra` while a filter is on (style.css stripes by nth-child, which counts hidden rows). Print reads every row, filtered or not.

- **Money rules: receipt number and date follow the money (21 Dec, owner request; `money-rules.js`, `income.js applyMoneyRules`, `all-payments.js storePayment`, `app.js santhaTicked`):** (1) when a person's money is REMOVED (amount cleared / 0 in a payment tab or an Overview box, the முடி காணிக்கை tick taken off, the தலைக்கட்டு வரி tick taken off) the receipt number of that line goes too, and the தேதி where the table has one; the number goes back to the counter when it is the latest (`giveBackReceiptNumber`, only if nobody took the next). The line itself stays (amount 0). (2) when money is ENTERED on a line with an empty தேதி (first money, or money again after it was removed) the date becomes today (`todayIso()`, the device's date); a date that is already there is never replaced. The head tax has no date. Cancel in the receipt box after a முடி காணிக்கை tick restores the line's date as it was before the tick. **(3) From 2027 on (28 Dec, owner request after "Warning: Heart Logic"):** a donation line's date, now named இரசீது தேதி, is always the day its money was last entered or changed (income.js applyMoneyRules and all-payments.js storePayment use `autoDateFunction` of money-rules.js), and the date box is read-only for those functions (`incomeCell`). Money removed still takes the date and the number away. Functions before 2027 keep rule (2). Head taxes already print the tick day. The 2027 test data was left as it was. Test: `tests/auto-date-2027.mjs`.

- **[Replaced 22 Dec, see #17: only the பெயர் is pinned, 210px] S.No and பெயர் stay pinned on the line tabs on a phone (21 Dec, owner request, "pin the name"; `income-pin.css`, `income.js incomeColumnWidths`, `line-filters.js`):** on a screen up to 600px, the line tabs (திருப்பணி, நன்கொடை, பௌர்ணமி, Land, முந்தைய இருப்பு, உண்டியல், செலவு) keep S.No (left 0) and பெயர் (left 70px) fixed while the rest scrolls sideways, in the header, the filter row and every row. For that the name column is 104px wide on a phone (`NAME_PHONE_PX`, the same width the Overview uses), so the table is about 1165px there instead of 1280px; on a laptop nothing changes. Rule 0b still holds: header and body tables read their `<col>` widths from the same `incomeColumnWidths()`. `body.view-income:not(.view-all) .income-table` also switches to `border-collapse: separate` on a phone: with collapsed borders the line next to a sticky cell belongs to the table, so the English name sliding underneath showed through that one pixel. The filter row's cells now carry the `ic-<field>` class like the header (`line-filters.js`) so the same rule pins them. The sticky stack, the shrink scale and `#income-thead-wrap` were not touched.


## 17. Phone layout (22 Dec, owner requests, "Warning: Heart Logic" given each time; phones only = max-width 600px, the laptop layout is unchanged)

Files: `tabs-menu.js/css`, `hbar.js/css`, `ledger-pin.css`, `income-pin.css`, `all-view.css`, `all-view.js`, `all-sums.js`, `income.js`, `function-lock.js/css`, `touch-scroll.css/js`. Test sizes 360, 390, 430, 1280.

- **ONE phone width for the Tamil name, 210px, on every table (`NAME_PHONE_PX` in income.js):** as wide as the English Name column. It feeds the line tabs
  and செலவு (`incomeColumnWidths`), the Overview (`ALL_NAME_PHONE_PX = NAME_PHONE_PX` in all-view.js) and the தலைக்கட்டு sheet (income.js sets the CSS
  variable `--name-phone-px` on `<html>`, ledger-pin.css reads it). Change the one number and no tab can drift. At 390px that leaves about 130 to 150px
  for the part that slides. The name box cuts a long name with an ellipsis (6px side padding).
- **[Replaced 30 Dec, see the end of this section: ONLY S.No is pinned on a phone, on every tab] ONLY the name is pinned on a phone, on every tab (22 Dec):** Overview (S.No, Roll No. and Ab. scroll away; `all-view.css` pins nth-child(3) or (4), `body.all-pin4`),
  the line tabs and செலவு (S.No is no longer pinned; `income-pin.css` pins `.ic-name`, header z-index 4, body z-index 1, `border-collapse: separate`),
  and the தலைக்கட்டு sheet (`ledger-pin.css`: table width 874px + the name, 4th column sticky `left: 0`). The order at scroll 0 is unchanged. The header,
  the filter row and the rows use the same selectors, so they stay aligned.
- **Overview footer sums stay under their columns:** `all-sums.js` puts an empty lead span for the unpinned columns into the sums track;
  `phoneSums = matchMedia("(max-width: 600px)")` must stay in step with the CSS query.
- **A real sideways scrollbar in the red footer (`hbar.js/css`):** a child of `#totals-banner` (first child in index.html), on its top edge (`bottom: 100%`),
  12px tall, cream track and orange thumb (44px minimum, an invisible 8px halo for fingers). Draggable; a tap on the track pages by 0.9 of the frame. It
  drives whichever wide table is shown (`sheet-tbody-wrap` or `income-tbody-wrap`) and is hidden when nothing scrolls. While on, the page's bottom
  padding grows by 14px (and `#save-failed` moves up the same amount) so the last row is not hidden.
- **One dropdown instead of the வரவு pills on a phone (`tabs-menu.js/css`):** the trigger shows the current tab (starts as Overview). The menu is a floating Since 30 Dec (owner request, direct, "Warning: Heart Logic" given) the same dropdown also shows on TABLETS: the one breakpoint in tabs-menu.css is `max-width: 1024px` (was 600px). Wider than that (laptops) the pills are as always. Checked at 768x1024 and 1024x768: opening the menu does not change the pinned title's height. Since 30 Dec (owner request, "Warning: Heart Logic" given) on a PHONE ONLY (600px and narrower) செலவு is the LAST item of the dropdown and the "வரவு:" label is hidden. There are two செலவு buttons (`income.js`: `.expense-out` beside the dropdown, `.expense-in-menu` inside it); `tabs-menu.css` shows exactly one per screen, and `syncTabsMenuLabel` ignores the hidden copy so a tablet's trigger never says செலவு. Both are `.income-btn`, so the one click handler and the active look treat them alike. Test: `tests/expense-in-dropdown-phone.mjs` (62 checks, 360 to 1280px).
  `position: absolute` panel, so the sticky stack never changes height (241px at 390px; 281 at 360; 245 at 430). The markup is the same on every screen:
  above 600px the wrapper is `display: contents`, so the laptop shows the pills as before. The open state is not stored (the title block is redrawn on
  saves). The செலவு pill and "Next 918" stay outside it. `updateSheetTitle` (app.js) wraps the tabs in `tabsMenuHtml`; `syncTabsMenuLabel` runs from income.js.
- **A completed function shows no delete cross (any screen; `function-lock.js` `functionCompleted`, class `fn-completed`, `function-lock.css`):** completed
  means the admin marked it, or 15 January of its year has passed, whether or not the admin has unlocked it. The cell stays and the cross is
  `visibility: hidden`, so the column and every row keep their size. Consequence (owner chose it): on a completed function a row cannot be removed from
  this page, even when unlocked. A running function keeps the cross. This is separate from `fn-locked` (which switches the boxes off).
- **A swipe on a text box scrolls the table, not the text (phones, owner request 22 Dec; `touch-scroll.css/js`):** on a phone, dragging a finger on a long name
  (cut with "...") used to slide the text inside the box and the table did not move. Now an unfocused text box that is a direct child of its cell
  (`td > input[type=text]`, in `#sheet-body` and `#income-body`) has `pointer-events: none`, so the swipe lands on the cell and the table scrolls. A TAP on the
  cell focuses the box (`touch-scroll.js`, a delegated click handler; caret at the end; skips disabled and read-only boxes, buttons, ticks, links). A focused box
  takes touches again, so editing works as before (a swipe on the box being edited still slides its text). NOT covered on purpose: the amount box with the
  receipt icon (it sits in `.cell-flex`; a phone hands a tap near a button to the button, so a tap at the edge of the amount was lost when tried), dates,
  ticks, and the Members page. `overflow: hidden` on the box does NOT stop the sliding (tried). Do not move the focus to `pointerup`: iPhones may not open
  the keyboard from it (not tested here).
- **Known, mostly gone (28 Dec: every income tab's total label is now just "மொத்தம்", `income-categories.js`, `tests/income-total-label.mjs`; it was "மொத்த நன்கொடை" and "மொத்த திருப்பணி நன்கொடை"):** on the line tabs the bottom total label sits under the Roll No. column; when that column scrolls away
  on a phone the label shows cut off over the pinned name. Not seen with long real Tamil names (the test data had only "Member N").
- **Verified only in headless Chrome (a simulation, not a real phone or finger),** with fake data (6 people, 1 function, no payments). The case of a
  function with the head tax off (no Ab. column) was not tested on a phone.
- **Pinned name above sliding text boxes (`pin-layer.css`, `v=20261222h`, 22 Dec, Heart Logic permission given).** Owner report, Samsung S23 Ultra, Chrome:
  while the finger is moving, on SOME rows (rows with long text in other columns) the right-hand columns painted OVER the pinned Tamil name; it cleared when the
  finger stopped; desktop Chrome's phone mode was fine. NOT reproduced in headless Chrome (checked: pin on every row also with no Roll No., solid background
  in every row state, header and body aligned to 0px at fractional scrolls, S23-like sizes and pixel ratios, finger held down mid-swipe), so the cause is
  a likely one, not proven: on Android a text box with overflowing text is a small scroller with its own paint layer, and while the compositor moves the page
  alone such a layer can be drawn above a `position: sticky` cell. Fix, phones only: every pinned name cell (header and body, all four tables) gets
  `transform: translateZ(0)` (its own top layer) and the text boxes in `#sheet-body` / `#income-body` get `position: relative; z-index: 0`. Keep
  `pin-layer.css` LAST among the pin files; its selectors must stay in step with the pinned cells of `all-view.css`, `income-pin.css`, `ledger-pin.css`.
  The test that counts: photograph the pinned name cell with the other columns empty and again with long text, finger held mid-swipe; the two pictures must
  be identical (0 different pixels; true on all six views). **Owner must confirm on the S23 (hard reload).** If it still overlaps: send a mid-swipe
  screenshot; next step is variants behind a URL switch (A, B, C) to find which one is clean on the device.
- **Known and left:** after every save the pinned name cell flashes a see-through green or red for about a second (`row-blink`, `style.css`); the sliding
  columns show through it for that moment. Seen on desktop too.

---

## 18. Every amount of money shows the rupee sign, close to the number (owner request, direct; "Warning: Heart Logic" given; DONE 27 Dec)

**The rule:** wherever money is shown, it is written by ONE helper, `formatRupees(n)` in `../money-format.js` (next to `formatMoney`): the rupee sign, a thin space, then the amount, e.g. `₹ 1,09,203`.
The gap is **U+202F (narrow no-break space)**, on purpose: as small as a gap can be and still not touch the number, and it NEVER breaks a line. (U+2009, the ordinary thin space, looks the same
but a narrow cell, like the head tax cell, then drew the `₹` alone on one line and the digits under it: that is why it was not used.) A normal space is too wide, no space makes the sign stick to the digits.
Nobody types a `₹` by hand: every screen calls `formatRupees`. This is the standard for what exists and for everything added later (new cards, tables, totals, popups, receipts).

- **Now follows it:** the Accounts sheet (price beside each tick, the Collected / Need strip), the Overview (prices, column sums, Grand Total), every வரவு tab's total and bottom strip, the "are you sure" question
  (money-guard.js), the receipt popup line, the receipt PICTURE (`₹ 1,000`, was `Rs. 1,000`), the printed tables, and the whole Dashboard (`money()` in `core.js` calls it: tiles, count-up, bar lists, tables,
  notes, Compare, Funds, Unpaid, the Admin questions, Log History).
- **Does NOT use it:** money **input** boxes (the user types digits only: `filterWholeNumber`, `showMoneyBox` stay as they are), column headings, the chart axes (plain numbers), and the invitation pages
  (they keep their own printed form: `₹` + a non-breaking space).
- **`parseMoney` reads it back:** it strips commas, the `₹` and any space, so code that reads a SHOWN amount (the fixed-price tick in money-guard.js, the Dashboard count-up) still gets the number.
  The print table's number test (`PRINT_NUMBER`) accepts the sign, so printed amount columns still line up on the right.
- **Sizes:** the sign takes the size and colour of its amount, so a big card number gets a big sign. It is never a separate, smaller badge, and it adds no padding of its own.
- **Do not:** show a `₹` inside an input box, put `₹` in a column heading, or build the string by hand somewhere.

## 19. The Edit popup (owner request 26 Dec; "Warning: Heart Logic" given, the last column is in section 15 and the 1280px sheet width)
The last column (`.note-th` / `.note-cell` / `.note-btn`, still 30px, so the sheet width is unchanged) is now a small pen: **Edit**. It opens the add-member popup's form in
"edit" mode (`amMode`, `amSetMode`; `edit-member-popup.js`): the person's பெயர், English Name, Home Address, Postal Address, two mobiles, பிறந்த தேதி and the row's note
(குறிப்பு, still the hidden `.f-paid` = `ledger_entries.paid`). Nothing is written until Save. Only the changed boxes go to `people` (same checks as the Members page: a name
needs a name, no repeated name, a valid number; an untouched old number is not re-checked). The note is saved with `scheduleSave(..., true)` and AWAITED before the sheet / Overview is
drawn again (so the new row has the saved note). A locked function: the pen still opens, the note is read-only, the person's boxes can still be saved (they are the people list, not
a function's money; no ledger write happens). `.note-btn` stays in `FN_LOCK_STAY_ON`. The old note popup (`.note-pop`) is gone.


## 20. Loading after login: reads start early (owner request 30 Dec, direct; "Warning: Heart Logic" given; early-reads.js)
- Before: password accepted -> wait about 1.9 s (green blink + gate slide) -> read members, functions, funds -> wait for all -> read ledger and payments -> draw. Three waits in a row.
- Now: `startEarlyReads()` (early-reads.js) runs the moment the password is accepted (and again, harmlessly, in `unlockApp` for a visitor who was already signed in).
  It sends members, functions, funds and the absent check at once, and sends this function's ledger and payments as soon as the functions answer (not waiting for the members).
- The loaders are unchanged in what they do: each asks `takeEarly(name)` first and falls back to its own query. An early read is used ONCE and for 10 s at most (`EARLY_READ_MAX_MS`), so every later reload reads fresh data.
- The function that opens is chosen by `pickFunctionId` (app.js), the one rule used by both the pills and the early reads. Change DEFAULT_FUNCTION there only.
- A database query only goes out when something waits for it: `keepEarly` wraps it in `Promise.resolve()`. Without that nothing is sent early.
- absent.js keeps the question as a promise (`absentQuestion`), so two callers share one request.
- Timing, fake database with 250 ms per request: all data in at about 0.9 s after the click (was about 2.4 s).

## 21. WhatsApp with several receipts: "this one" or "all" (owner request 30 Dec, direct; "Warning: Heart Logic" given; receipt-all.js)
- A person with 2 or more receipts (the receipt box has the arrows, receipt-carousel.js): pressing WhatsApp first asks "This receipt only" / "All N receipts (one picture)". One receipt: no question, as before.
- "This" = the picture on screen, as before. "All" = ONE tall PNG with every receipt of the person stacked one below the other, in the order of the arrows (தலைக்கட்டு வரி first, then the payment columns). It is copied to the clipboard like the single one.
- The clipboard copy must happen in the click itself (13: no await before it). So `allReceiptsBlobPromise()` is called inside `sendReceiptOnWhatsApp` and its promise goes straight into `ClipboardItem`. Each popup button is a click of its own.
- Two mobile numbers: first "which receipts", then "which number" (receipt-pick.js). The popup code is one function, `showReceiptChoice`; the which-number popup is built on it.
- A tall stack is shrunk to ALL_RECEIPTS_MAX_PX (15000) because a phone's canvas has a size limit.
- Receipts with no receipt number (old lines) show the title இரசீது எண் with no number (since 25 Dec the number is in the title, not a table row); the picture is still made.
- "All" also files EVERY receipt on its own (owner request 30 Dec): the one in the box as always (`keepReceiptCopy`), the others by `saveOtherReceipts()` (receipt-all.js) into the Receipts folder, else Downloads, each with its own file name (`receiptFileName(d)`). Only receipts with a receipt number are saved; one already saved (`item.kept`) is not saved twice. "This" saves only the one on screen. After "All" the status line says only "Copied N" (N = number of receipts), with no paste instructions and no folder note; errors are still shown in full.
- The rule that Cancel/Close, number box and Print work on the receipt in the middle is unchanged. 

## 22. Small UI rules added 30 Dec (owner requests; all additive)
- **Tick boxes on phones (600px and below; `tick-phone.css`, `all-view.js`):** the தலைக்கட்டு வரி tick is 26px (was 18), its column 146px (was 120), the Ab. box 28px (was 22). On the Overview the santha and fixed-price tick columns get +26px (`TICK_PHONE_EXTRA_PX`, `roomForTick`). Wider screens unchanged.
- **Receipt picture on phones (`receipt-phone.css`, `receipt-fit.js`):** the space around the picture is trimmed and the caps are `RF_MAX_PX` 470 / `RF_MAX_SCREEN_SHARE` 0.54 (were 420 / 0.46). Laptops/tablets: `receipt-compact.css` (see 13h) trims only the space around the picture, never the picture.
- **Blink after adding a person (`blinkRowWhenStill`, shared.js; `add-member-popup.js`):** the new row blinks only once it has stopped moving (8 still frames, gives up after 2500 ms), so the blink is seen after the page has scrolled to it.
- **Login card (`gate-early.js`, root; both login pages):** for a first visit (no saved login) the card is shown at once and the Login button stays off until `app.js` `revealGate()` switches it on; a saved login keeps the card hidden as before. The two PearlFox logos are not lazy-loaded. Never let the button work before `app.js` is ready.
- **One row on tablets (`tablet-title.css`; a tablet is 700px to 1024px wide, OR any touch screen up to 1500px wide, because an Android tablet held sideways is about 1280px; the same rule is in `tabs-menu.css` and `tablet-header.css`):** [title] [வரவு: dropdown, செலவு, Next] [Print] sit on ONE line (owner request, direct, "Warning: Heart Logic" given). Only `order`, `flex` and a left margin change; nothing the pinned stack, `syncSheetTitleCollapse` or the 0.7 scale measures is touched. Phones, 601-699px and laptops/desktops with a mouse keep the two rows. The three do not fit on one line below about 670px, hence 700.
- **Shorter top banner on tablets (`tablet-header.css`, same tablet rule):** the orange banner goes from 65px to 49px (owner request, direct, "Warning: Heart Logic" given). Only `header:has(.header-logo-main) h1 { min-height }` changes (90px to 64px); no transform or padding rule is touched, and `syncHeaderTitleCollapse` re-reads the title's height on resize, so the margin follows. Phones (59px) and laptops (65px) unchanged.
- **Overview footer sums glide with the table (`sums-follow.css`, `all-sums.js`):** the sums used to be moved by a script on every scroll event, which waits for the busy main thread (1000+ rows) and stuttered while the table (scrolled by the browser itself) glided. Now a CSS scroll-driven animation ties the sums to the table's scroll position (`#income-tbody-wrap` is the scroll timeline `--income-x`, `timeline-scope` is on `body`); `all-sums.js` only puts the travel distance in `--income-max` when the size changes (`placeAllSums`, which now also watches the table). A browser without the feature does not match the `@supports`, and `moveAllSums()` moves the sums as before, with ONE cheap write per scroll (it used to measure and resize on every scroll as well). `SUMS_FOLLOW_BY_CSS` (JS) and the `@supports` (CSS) test the same two features: keep them in step. The column header (`#income-thead-wrap`) is still moved by the script in `app.js` (`follow(rows, head)`): it holds the pinned columns and the swipe-on-header, so it was not changed.
- **Tablet: shorter Overview column-name row and compact footer button row (owner requests 30 Dec; `tablet-header.css`, `tablet-footer.css`):** on a tablet (the shared tablet rule) the Overview's first header row (`body.view-all #income-head tr:first-child > th`) has line-height 1.12 and 2px top/bottom padding (44px down to 33px; the other tabs, phones and laptops are unchanged). The footer's last row (the `உறுப்பினர் விவரம் (renamed from தலைக்கட்டு விவரம் on 23 Dec, owner: the correct name)` and `Admin` buttons, `.banner-left-group`) goes from 46px to 36px by setting `--row-bottom: 36px` and 3px top/bottom button padding (footer 98px to 88px on the Overview, 72px to 62px on the other tabs). Words, font sizes and widths are not touched; nothing is transformed.
- **Pinned column header glides with the rows (owner request 30 Dec; `head-follow.css`, `head-follow.js`, `app.js`):** the header (`#income-thead-wrap`, a separate scroll box) used to copy the rows' `scrollLeft` in a scroll handler, which waits for the main thread and stuttered. On 601px and wider (tablet and laptop) the browser now ties it to the rows' scroll position (CSS scroll-driven animation, timeline `--income-x`, distance `--income-max` measured in `head-follow.js` for every tab): the header table slides left by the scroll, and the Overview's pinned header cells (first 3, or 4 with `all-pin4`: they sit at their natural place, so "pinned" means "does not slide") get the same distance back. The header's own `scrollLeft` stays 0. While a finger is ON the header, `app.js` calls `headDrive(true)`: `body.head-drive` turns both animations off, the header is put at the rows' position in the same moment and scrolls natively, the rows follow it (the swipe-on-header feature is kept); `headDrive(false)` runs when the box lets go (900 ms after the finger lifts). Phones (600px and narrower: the header pins only the name and its natural place is not its pinned place) and browsers without the feature keep the script copy (`headFollowedByCss()` is false, so `app.js` copies `scrollLeft` as before). The 601px width is in three places: the `@media` in `head-follow.css`, `HEAD_FOLLOW_QUERY` in `head-follow.js`, and the phone block in `all-view.css`: keep them in step. No transform on `header h1`; the pinned stack and the title are not touched.
- **PearlFox mark in the red footer, right of the Admin button (30 Dec, owner request, direct, "Warning: Heart Logic" given; `pearlfox-mark.css/.js`, `data-pf-inline` on `#banner-left-group`):** the mark is a child of the button group, `position: absolute; left: 100%`, so it takes NO room in the group: the group keeps its size and stays exactly centred (the group centre is measured equal to the screen centre at 360 to 1280px), and the footer heights are unchanged (88 / 62px; phones 86 / 60). It shrinks by width because the free room beside the group is (screen - group) / 2: wide = "Powered by" + fox + name, up to 760px = fox + name, up to 560px = the small fox only. Never make the mark part of the group's flex flow (it would push the buttons off centre). The end-of-page mark on the Accounts page was removed for this. Test: `logo6.mjs`. The Members page footer got the same mark (owner request, same day; `data-pf-inline` on its group, tested locked and editing, `logo7.mjs`); its end-of-page mark was removed.

## 23. The receipt picture follows its own rule book (owner request 25 Dec: "keep this as heart rule for receipt")
`function-expenses/RECEIPT_RULES.md` is the rule book for `receipt-image.js`.
**RULE 1 (HEART RULE, owner decision 25 Dec: "fix this font size as constant, it should not change on any type of receipt"): EVERY font size on the receipt is a constant in the one frozen table `RECEIPT_SIZES` (top of `receipt-image.js`), the same on every receipt.**
The sizes: அருள்மிகு 26, temple name 36, temple address 26, the two community lines 26, tagline 26, title (இரசீது எண் - 1004) 36, the four labels 26, the row values 26, the orange box name 36 and amount 36, the English words 26, the A4 copy label 30, Powered by 22.
Every text is drawn by `drawFixed` at exactly that size and is never shrunk. THE ONLY THREE THINGS THAT MAY GO SMALLER (each chosen by the owner): a long orange-box name (36 down to 30, never below, then the last words are cut), a crore-size amount (its digits), and the English words under the box (one line, so a big amount makes them smaller: 24 at ₹99,999).
A long name or address in the table never gets smaller: it wraps and the rest is cut. Do not add, change or "just nudge" a size without the owner saying so: change `RECEIPT_SIZES`, its copy `DECIDED` in `tests/receipt-fixed-sizes.mjs`, the design lock and RECEIPT_RULES.md rule 1 together.
The sizes were found with the REAL fonts (the project's own files, rule 1c below), never a fallback font; the temple name needs 892px at 46 (room 720) and community line 1 needs 861px at 30 (room 770).
Rule 00: the WHOLE receipt design is LOCKED by `tests/receipt-design-lock.mjs`; run it after any receipt change (list in RECEIPT_RULES.md section 12).
Rule 000: ONE SIZE, ALWAYS 840 x 1173; nothing may make it taller or wider (owner decision 25 Dec). Every receipt picture (WhatsApp, Save, Print, A4 sheet, Admin Receipt View) is that same picture from the one function `renderReceiptBlob(d)`; it takes no size or scale. Fixed rows: name 2 lines, address 1, event 1, box title 1 (30px if long), words 1; too long is cut or drawn smaller, never taller. `tests/receipt-one-size.mjs` and `tests/receipt-limits.mjs` check it.
Rule 15 (labels): the four labels and the narrow first column (ends at 220px since 25 Dec) never move or change; `tests/receipt-labels-fixed.mjs` checks it (owner request 25 Dec).
Rule 1c (25 Dec, owner request "fix the font size"): the receipt is drawn only with the project's own font files (`receipt-fonts.js`, `receipt-fonts/`), never Google, so it looks the same on every phone.
`tests/receipt-fixed-sizes.mjs` checks the constant table, every drawn size and every fit with the real fonts. Never measure with a fallback font.
Rule 0: the "Powered by PearlFox" capsule is FIXED (`POWERED_BY` in `receipt-image.js`); no other receipt change may alter it (owner decision 25 Dec). The same test checks it.
Change a rule only when the owner says so, and then change the book, the code and the test together.

**[The edge-to-edge part was replaced 30 Dec: 18px each side, see the last paragraph] All tab on a phone (28 Dec, owner request after "Warning: Heart Logic"):** at 600px or less ONLY the S.No column is pinned (it was only the name, from 22 Dec). Roll No., Ab. and the Tamil name scroll with the rest, and the frame is edge to edge (`--all-w` is the full screen width, not window minus 48px). `all-view.css` (phone block) and `all-sums.js` (`pinned = 1` on a phone, no empty lead) must stay in step; computers and tablets are unchanged. `tests/all-phone-pin.mjs` (22 checks; `SHOT=/path/prefix` also saves pictures).

**Line tabs, செலவு and தலைக்கட்டு on a phone (30 Dec, owner request after "Warning: Heart Logic", "Phones only"):** at 600px or less ONLY the S.No column is pinned on every Accounts tab, as the Overview already was since 28 Dec (so the name is no longer pinned anywhere; it scrolls with the rest). `income-pin.css` pins `.ic-sno` in `thead` and `tbody` only (header z-index 4, body z-index 1; the footer's own `.ic-sno` cell is NOT pinned, like the Overview footer's label), `ledger-pin.css` pins the 1st cell (the sheet still gets `874px + --name-phone-px`, the name box keeps its ellipsis), and `pin-layer.css` puts its `translateZ(0)` layer and soft edge on exactly those S.No cells (Overview: the 1st cell). The red "Link" button of a line without a Roll No. is anchored to the scrolling name cell (`roll-warning.css` `position: relative`; the old sticky override is gone). 601px and wider: nothing changed (nothing pinned on the தலைக்கட்டு sheet and the line tabs). Test: `tests/phone-pin-sno-only.mjs` (360, 390, 600px: S.No stays, name scrolls, header and rows; 601 and 1280px: nothing pinned), and `tests/all-phone-pin.mjs` for the Overview.

**Phone side space and compact S.No (30 Dec, owner request after "Warning: Heart Logic", permission given; phones only = 600px and below):** every table on every Accounts tab keeps **18px** of space on its left and its right (it was 12px, and 0px on the Overview since 28 Dec). `phone-table-layout.css` sets `main` and `.sticky-top-inner` to `padding-inline: 18px` in ONE rule (they must always match, see the HEART LOGIC note above `.sticky-top-inner` in `style.css`); the Overview frame is `--all-w: min(--income-w, 100vw - 36px)` (`all-view.css`). The S.No column is **46px** on every tab, the Overview's width: `income.js` `SNO_PHONE_PX` (also written to `--sno-phone-px` on `<html>`, which `ledger-pin.css` reads: the தலைக்கட்டு sheet is `804px + S.No + name` wide). The income tables lose the phone minimum width of 720px (`table.sheet.income-table { min-width: 0 }`), which had stretched the narrow செலவு table and with it every column. The தலைக்கட்டு sheet's S.No measures 46.x px (collapsed borders). 601px and wider: nothing changed. Tests: `tests/phone-table-layout.mjs` (360, 390, 600px: gaps and S.No on four tabs; 601 and 1280px: unchanged), `tests/all-phone-pin.mjs` (Overview frame now 18px each side).
