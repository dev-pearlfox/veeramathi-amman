# PRD: Sri Veeramathi Amman Thunai

Product requirements. Live at <https://veeramathi.pearlfox.io>. Status: kept in step with `main` (the latest commit is in `git log -1`); what is still open is in `TASKS.md` (owner's local notes).

Companion docs: [ARCHITECTURE.md](./ARCHITECTURE.md) (how it is built), [DESIGN.md](./DESIGN.md) (how it looks),
[RULES.md](./RULES.md) (how we work), `TASKS.md` (owner's local notes) (what is next), [MEMORY.md](./MEMORY.md) (what we decided
and learned).

---

## 1. Purpose

A temple society keeps the money records of its yearly festival (the main one is தை திருவிழா, in Thai month) and
the other functions. Today that means ledgers, receipts and a printed invitation booklet. This product replaces
the paper work with two small websites:

- one for **entering** the data (Accounts), and
- one for **seeing** it and producing the invitation (Dashboard, called "Admin Page").

## 2. Users

| Who | Uses | Needs |
|---|---|---|
| Society clerk / treasurer | Accounts | Fast data entry, often on a phone or tablet; receipts to hand out or send; never lose an entry. |
| Society office-bearers | Dashboard | Totals per function and year, who has not paid, a printable booklet. |
| Owner (Manvi, PearlFox) | Both | Small, safe changes; nothing that breaks the pinned layout. |
| Members | Nobody logs in | They receive a receipt picture (WhatsApp or print) and the printed booklet. |

## 3. Goals

1. Record every rupee in and out per function, per year, with a receipt number.
2. Make paid / unpaid obvious (head tax is a fixed amount per function, ticked when paid).
3. Hand the member a clear receipt straight away.
4. Show totals and year-on-year comparison without a spreadsheet.
5. Produce the invitation booklet from the same data, ready for the print shop or WhatsApp.
6. Work on a phone. Stay cheap: no server, no build, no paid backend.

## 4. Non-goals

- No public pages with member data. Everything needs a login.
- No member self-service login.
- No login per person (owner, 27 Dec): the committee shares ONE Accounts password and ONE Dashboard password. Log History shows which login made a change, not which person. When someone leaves the committee, change the password on the Dashboard Admin page.
- No paid messaging service. Receipts go out as a picture through the device's own share sheet.
- No "forgot password" email. The login emails end in `.local` and cannot receive mail; resets go through Supabase.
- No build tooling or framework.

## 5. Features

### 5.1 Accounts (`function-expenses/`)

**Members page.** Two lists: **தலைக்கட்டு** (the house heads, in family tables, each table's S.No. restarting at 1) and **Donors** (Others). Fields: Tamil name,
English name, Home Address and Postal Address (each with its own popup), two mobile numbers (with country code), date of birth, S.No., Roll No. (fixed to the person,
starts at 1001, in sheet order for the first 86 heads since the one-off renumbering of 26 Dec, தலைக்கட்டு only; donors get D1, D2 ...), a Created column, an Avoid flag. No repeated name: names are compared loosely (a Tamil title, dots, spaces, commas and dashes are ignored), and a person is in ONE list only (தலைக்கட்டு or Donors); a new person whose mobile or English name is already in the other list is asked about first. Column filters (both name boxes search the Tamil and the English name; S.No., Roll No., mobile and date boxes accept only the characters they can hold), print, a lock mode that keeps
accidental edits out. Every தலைக்கட்டு member is on every function's sheet, except those marked Avoid (unless they already have an entry for that function, so
recorded money never disappears). A printable A4 list of people with no mobile number exists too (`missing-phones.html`).

**Add and Edit a person (Accounts page).** The round **+** in the red footer (on every tab) offers தலைக்கட்டு or Donors and opens a popup with the Members page's
rules (a name is needed, no repeated name, a valid mobile). A தலைக்கட்டு person goes to the end of the last family table; a donor gets a D-number. The last
column of the sheet and the Overview is a small pen: **Edit** opens the same form with the person's boxes and the row's note. Both work on a locked function
for the people list (no money is written). On a phone the popup is full screen with a Save bar that stays in view.

**Accounts page tabs.** After login it opens on the **Overview** (later it remembers the last tab): ONE table with every person (தலைக்கட்டு, then donors), the
head tax tick and a receipt icon and amount for each other payment, sums in the red footer. Then the **தலைக்கட்டு ledger sheet** (one row per member per
function: receipt no. இரசீது எண், தலைக்கட்டு வரி ticked when paid, **Ab.** absent for this function only, the Edit pen, total). Autosave; edits are saved if the tab is
closed or hidden; a save that did not reach the database is never silent (a "Not saved" banner, Retry, automatic retry, a leave-page guard).

**வரவு tabs**: முந்தைய இருப்பு, உண்டியல், திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை, and any Fund Collection the admin added to that function. Which tabs a function
has is chosen in the Dashboard's Add Function popup, not on the Accounts page. Each has its own columns and total label (see `income-categories.js`), a
filter row and a Roll No. column that links a payment line to a person on the Overview. The two donation tabs have a மொபைல் எண் column after பெயர். When the பெயர் box is left and its
text exactly equals a member's Tamil name (or English name, ignoring capitals), that member's mobile is copied into the row, replacing what was typed (a copy, not a link).
**செலவு** is a free list (description, amount, note); a new function starts with last year's செலவு line descriptions (amounts 0).

**Completed functions are locked.** A function is completed by itself after 15 January of its year, or earlier when the admin marks it in Dashboard > Admin.
A locked function is read-only on the Accounts page (no delete cross, money boxes closed, receipts can still be opened to look at).

**Receipts.**
- Ticking a payment box opens the receipt box; so does the receipt icon next to any paid amount. It shows the receipt number, a preview picture and the buttons
  **WhatsApp**, **Print receipt**, **Save and close** and **Cancel / Close**. Nothing is sent by itself. All of them stay off until the receipt has a number.
- A person with more than one receipt in the open function (head tax first, then every paid line) gets arrows, "2 / 4", faded neighbours and a smooth slide;
  WhatsApp stays one receipt at a time. Cancel undoes the payment only for the box opened by the tick and only until something was sent, printed or saved.
- The picture (1080 x 1618): an orange banner, four temple lines, the Amma, the rows, the amount in words, an orange amount box ending in "/-", and a
  "Powered by PearlFox" capsule. The same picture is used for the preview, WhatsApp, the saved file and the A5 print.
- On a phone the preview shrinks (never under 200px) so the buttons need little or no scrolling.
- Receipt numbering: a pill after the செலவு tab shows "Next 107". Tapping it sets the starting number. After that, every payment with an empty receipt field takes
  the next number. **The counter is shared by every device** (one row in the database); with no signal the number stays empty and is typed by hand.
- Receipt folder (laptop Chrome or Edge only): pictures are filed into a chosen folder. File name:
  `<receipt no>_தலைக்கட்டு_இரசீது_<member full name>.png`.
- A person with two mobile numbers: WhatsApp asks which one to send to.

**Phones (600px and below).** A dropdown replaces the வரவு pills; a draggable sideways scrollbar sits on the red footer; only the Tamil name (210px) is pinned on every
table; a swipe on a name or note box scrolls the table instead of the text, a tap focuses the box.

**Print / save as PDF** for the ledger sheet and the members list.

### 5.2 Dashboard (`functions-dashboard/`)

- **Overview**: all years and functions: வரவு, செலவு, மீதி, charts, a scoreboard row per function (click opens it in
  Individual), and the receipts grouped by receipt number in blocks of 100.
- **Individual**: the same numbers filtered by Year and Function pills, the per-person ledger (one column per income kind; Total = the ledger total plus every kind), a Materials tile (the
  table is empty today), and the
  Unpaid சந்தா list with tap-to-call.
- **Admin**: add a function (a popup that also chooses which tabs the function starts with, and copies last year's செலவு lines), set a function's fixed
  prices (head tax, முடி காணிக்கை), **Completed functions** (lock and unlock), **Fund Collections** (a named drive such as Land Purchase inside one function,
  which becomes a tab on the Accounts page and is shown apart from the function's வரவு), **Log History** (what was added, changed or deleted in the last
  90 days), change the Dashboard and Accounts passwords, sign out, the **Invitation** card, and the **Address Directory** card (Open shows an A4 sheet with one table per person: தலைக்கட்டு by Roll No., then donors D1, D2...; row 1 Roll No. and name, then Home and Postal Address side by side (Home on the left) (all nine address lines on every card, an empty one in red), then `1st - ` and `2nd - ` mobile numbers, anything missing shows as red `?????????????`; Print / Save as PDF).
- **Compare**: any two functions side by side as a table (with the change, coloured good or bad) and as charts.
- **Receipt View** (an Admin card): a look-only table of every person with a carousel of that person's receipts for one function.
- A blue **Noticeboard** button in the banner opens the public board (5.4).
- **Print / save as PDF** of a one-page summary.

### 5.3 Invitation booklet

- Built from the live data for the festival the year **after** the accounts year (2026 accounts give the
  January 2027 festival).
- 12 pages, each 9 x 12 in. Order: cover, invitation letter, donors and appeal, the long lists (head-tax payers,
  donors), gifts in kind, expense list, income and expense summary. Blank pages are added so the count is a multiple
  of 4.
- Preview, one page at a time, pinch to zoom on touch. Every page is editable; a red "Edit Mode" banner shows. A Word (.docx) download of the preview.
- Three outputs: **Booklet print** (black and white, two pages per 18 x 12 in sheet, imposed 12|1, 2|11, 10|3,
  4|9, 8|5, 6|7), **WhatsApp sharing - Normal** (colour PDF, single pages), **WhatsApp sharing - Rich festive**
  (colour with maroon and gold frame, ornaments and styled tables).
- Cover: Amma in the middle, Ganesha on the left and Murugan on the right.
- **Nothing paid is never printed** (owner request 27 Dec): only paid people are in the head-tax list; a donor, திருப்பணி, fund or expense line of amount 0 is left out of its list and total (the numbering has no gaps); an item row of 0 on page 12 is left out, but its total rows always stay. A function whose expense lines are all 0 keeps its expense page with the title and the total only. Test: `tests/invitation-zero-items.mjs`.

### 5.4 Noticeboard (`noticeboard/`)

- Public and read-only. A visitor types a mobile number; only a number on the list gets in. It shows the person's own rows first, then every name and payment of the
  newest function and the one before, never a phone number, in Tamil or English, and a photo Gallery (open to all). No SMS and no PIN: anyone who knows a valid number sees
  the whole board (accepted by the owner). Guessing is limited (27 Dec): 5 wrong numbers from one internet address in 15 minutes, or 60 from anyone in an hour, lock the board
  for everyone who tries until the count falls (`noticeboard_wrong_tries`, `noticeboard-setup.sql`).

## 6. Business rules

- **Head tax (தலைக்கட்டு வரி)**: one fixed amount per function (default 1200), set on the Dashboard. A ticked box
  counts as that amount. The rule of who pays lives only in `function-rules.js`.
- **முந்தைய இருப்பு** (last year's leftover) counts in வரவு and மீதி on the Dashboard **only when one year is
  selected**. Across several years it would count the same money twice.
- **முடி காணிக்கை** is a tick with a fixed price per function (default 201). A tick or a typed amount on any payment line is its own receipt.
- **Fund Collection** money is NOT part of the function's வரவு or balance; the Dashboard and the invitation show it apart.
- A function is **locked** after 15 January of its year (or when the admin marks it completed): the Accounts page is read-only for its money.
- A function name is unique per year. A person's name is unique (Tamil name, or English name when there is no Tamil name), compared loosely: a Tamil title (திரு, திருமதி, செல்வி), dots, spaces, commas and dashes do not make a new name. A person is in ONE list only, head tax (தலைக்கட்டு) or Donors, never both.
- Income kind keys (stored in the database) are never renamed once data exists. Labels may change.

## 7. Quality bar

- Works on a phone first, then laptop. No sideways page scroll (the tables scroll inside their own box, with a draggable bar in the footer).
- Pinned header and filter stack stay put while the tables scroll (the "heart" layout, see HEART_LOGIC.md).
- Tamil text everywhere readable; amounts formatted the Indian way (for example 1,74,455).
- A page never silently loses typed data.

## 8. Open product questions

See `TASKS.md` (owner's local notes), section "Questions for the owner".
