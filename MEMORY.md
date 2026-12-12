# Memory: Sri Veeramathi Amman Thunai

Durable project memory: decisions and why, lessons learned, repo state, and what was and was not verified. Read this
first in a new session. Open work lives in [TASKS.md](./TASKS.md); standing rules in [RULES.md](./RULES.md).
Last updated after commit `202c4b8` plus the mobile column and auto-fill (this commit).

---

## 1. People and context

- **Owner**: Manvi (PearlFox). Works one small request at a time, often about phone layout, and says "commit and push"
  or "yes" when ready.
- **Users**: a temple society (clerk, treasurer, office-bearers). Data is Tamil. 82 members as of 2026-11-16.
- **Festival**: தை திருவிழா, in Thai month. The invitation printed in a given year is for the festival of the
  **next** year (2026 accounts, January 2027 festival).
- **Hosting**: public repo `dev-pearlfox/veeramathi-amman`, branch `main`, GitHub Pages, domain
  `veeramathi.pearlfox.io`.

## 2. Decisions and why

| Decision | Why |
|---|---|
| All tab filters (all-view.js `allFilters`) apply to BOTH groups | Owner wanted thalaikattu and Donors to read as one continuous table; kept in a variable, not read back from the boxes, because the header is redrawn on each visit |
| Two static sites, one Supabase DB, no build | Cheap, nothing to host or maintain, easy for the owner to open and check |
| Two separate logins (Accounts, Dashboard) with separate session keys | The clerk who enters data should not see or change the Dashboard's admin tools |
| Dashboard is **not** read-only (audit M7) | Its Admin tab adds functions, sets the head-tax price and changes passwords |
| RLS: any signed-in user reads and writes | Simple; the separation is in the pages, not the database |
| வரவு / செலவு tables use a pinned header table plus a body table with identical literal-px `<col>` widths | A single table with a sticky `th` cannot pin under the stack and scroll sideways. The shared width function keeps them aligned |
| Date tap on touch calls `showPicker()` | The custom calendar is desktop only; phones need their own picker |
| Receipt is a picture, sent through the device's share sheet; the laptop copies it and opens the chat | A WhatsApp link cannot attach a picture. The owner declined a paid messaging service, so this is the chosen route |
| Receipt numbering counter in `localStorage`, per device | No database change needed. A second device must be set up separately |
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

## 3. Lessons learned

- **Measure, then look.** Layout claims were checked with `getBoundingClientRect` in headless Chrome, then a
  screenshot. "Looks fine" without measuring has been wrong before.
- **Real PDF output differs from screen.** A colour filter looked right on screen and drew boxes in the real PDF.
  Test the real output path.
- **A stale cached script can blank a page.** Bump `?v=` everywhere, every time.
- **An invisible overhang eats taps.** `#sheet-title` overhung row 1 and swallowed taps and swipes (fixed with
  `pointer-events: none`; controls inside re-enabled). The members ledger sheet has the same overhang, left alone
  pending permission.
- **Headless `printToPDF` of the full dashboard hangs** (also for the existing Normal mode), so a PDF of the whole
  booklet has not been produced in tests. A small page with the same styles exports fine.
- **Do not guess when an attachment is missing.** Ask for typed numbers.
- **Process**: killing leftover servers and Chrome processes after tests avoids port clashes; use a unique debug port
  per run; load screenshots in a separate step from the one that creates them.

## 4. Repo state

Latest commits on `main`:

| Commit | What |
|---|---|
| `c9462fc`, `a451131`, `16b1456` | Invitation preview (pinch to zoom, Edit Mode banner) and related work |
| `01593ca` | Receipt box |
| `4962390` | Accounts: settings pill, receipt numbering, folder, file names, row 1 fix, "மொத்தம்" label |
| `202c4b8` | Invitation: Ganesha / Murugan cover, Rich festive option (also `amman_2.png`) |

Deployed through `pages.yml`; the last run succeeded and the new files were fetched live.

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

## 5a. Invitation booklet, 2026 Final proof (12 Dec 2026, not yet committed)

- The designer's PDF (12 pages, 6 sheets at 18 x 12 in) is what is printed; the app's booklet is a draft and the WhatsApp PDF. The proof's text is
  outlined curves, so it was read from page renders and typed in by hand. Receipt books are the source of truth for spellings.
- Every decision (page 12 amounts, thirupani sort = amount then name, 23 donor and 7 head-tax name changes, the designer credit line, page 10 spellings)
  is in `backups/invitation-2026-final/make-doubts-pdf.py` (it builds the review PDF from the CSVs and SQL, nothing typed twice).
- Page 12 temple costs (Iyer 65,000, cleaners 26,000, abhishekam 45,740) are typed per year in `INV_TEXT.templeCosts` (invitation-text.js). No database field
  by the owner's choice. They add to the database expenses: total 3,37,000, closing balance 89,228 (2026).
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

## 5b. Add Function popup with the function's tabs (13-14 Dec 2026; Dashboard part pushed, Accounts part not yet committed)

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

## 6. Test tooling (not in the repo)

Scripts used in `/tmp` (lost on restart; rebuild as needed): a fake-Supabase copy of the Accounts page served on a
local port; a script that builds a fake-data copy of the whole project for the Dashboard; CDP scripts that open the
page, click the real buttons, measure and screenshot. Chrome is at
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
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
- Invitation page count is driven by row heights: `INV.donorRowH` (0.18in) must match what invitation.css draws for the donor table. A padding page is marked `data-padding="1"`; only the printer booklet keeps them.
- The Word download is HTML saved as `.doc` (no library, no build step). A real `.docx` or an exact copy of the preview is not possible without a library or pictures; the owner chose editable text with a simpler look.
- The invitation preview unit is a page or, in sheet view (`.sheet-view` on `#inv-overlay`), a sheet. `invPageNo` counts units; use `invUnits()`. Printing does not depend on the view.

- Invitation cover (invitation.css, block "cover (page 1)"): all parts are `position: absolute` in inches measured from the proof PDF, not flowed. Font sizes are small on purpose (the proof uses another Tamil font; ours is Noto Sans Tamil). If a cover text is changed, check it still fits via `invFitText`. The frame is off-centre on purpose (0.45 in fold side, 1.0 in outer edge); `body.inv-sharing` centres it.
- Cover garland: `toran.png` is six copies of the proof's 303x93 stencil tile stitched at the proof's offsets (not the old 1111x65 picture). If it is ever redrawn, `toran-maroon.png` (festive) must be rebuilt from it in colour 122,16,32. Images carry `?v=` in `invitation-cover.js` and `invitation-festive.css`; bump it when a picture changes. The side thin lines on the cover are two segments each with a gap for the peacocks (the festive peacock is a separate tinted file, so a white box would not work).
