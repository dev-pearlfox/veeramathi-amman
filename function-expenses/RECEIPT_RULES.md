# RECEIPT RULE BOOK (function-expenses/receipt-image.js)

**A Heart Rule.** The receipt picture always follows this book. Change a rule only when the owner says so, then change
this file, the code and `tests/receipt-sizes.mjs` together (and `tests/receipt-one-size.mjs` for the size). Say "Warning: Heart Logic" first.

## 000. ONE SIZE: 840 x 1173, ALWAYS (owner decision 25 Dec: "the receipt layout should be same always; height or width should not be allowed to grow")
- A receipt is **840 px wide and 1173 px tall, always**: whatever the name, address, event, title or amount say. Nothing may make it taller or wider.
  (5 : 7, the shape that fills a 100 x 140mm box, so four fit one A4 sheet.)
- Every part has a fixed place and a fixed number of lines (rule 5b). Text that is too long is cut or drawn smaller; it never adds height.
- **The SAME picture is used for everything: WhatsApp, Save, Print, the A4 sheet and the Admin Receipt View.** One function draws it, `renderReceiptBlob(d)`
  in `receipt-image.js`. It takes only the details: no size, no scale, no "bigger for print". Nobody may add a second drawing path or a second size.
- The A4 copy label (rule 14) is drawn inside the same size and never changes it.
- Only the picture shown on a screen (carousel, Receipt View thumbnails) or put in one long "All" WhatsApp image (`receipt-all.js`) may be shrunk when SHOWN.
- Tests: `tests/receipt-one-size.mjs` (also fails if any code calls `renderReceiptBlob` with a second argument) and `tests/receipt-limits.mjs` (15 very different
  receipts, all exactly 840 x 1173). Changing the size means the owner says so, then this book, the code, these tests, `receipt-view.css` (aspect-ratio),
  `receipt-sheet.css` and the design lock change together.
- Considered and NOT done: a double-size picture (1680 x 2346) for the A4 print only (it would break "the same size for WhatsApp and print"); a taller
  receipt when the text is long (REJECTED: the size must never grow).

## 00. The WHOLE receipt design is LOCKED (owner decision 25 Dec)
- Everything the owner approved (header, picture, title, table, orange box, words, capsule, sizes, weight, spacing) is saved as a fingerprint of
  three sample receipts: `tests/receipt-design.lock.json`. The check is `tests/receipt-design-lock.mjs` (it shares `tests/receipt-samples.mjs`).
- Run it after EVERY change to anything in section 12 below. If it fails, the receipt looks different: undo the change.
- Only when the owner asked for a design change and approved the new picture: run it with `--accept`, then update this book in the same step.
- The fingerprint belongs to this Mac's Chromium and fonts. On a new computer or after a Chromium update, check the pictures by eye first, then `--accept`.

## 0. The brand capsule is FIXED (owner decision 25 Dec)
- The "Powered by PearlFox" capsule has its own settings, `POWERED_BY` in `receipt-image.js`: text 22px, weight 500, capsule 42px high,
  logo 30px high, 20px side padding, 10px gap, centre 54px above the bottom edge, right edge level with the orange box.
- **Nothing else on the receipt may change it.** Not `TEXT_BIG`, `TEXT_NORMAL`, `TEXT_WEIGHT`, not the height of the orange box,
  the words, the table or any other layout. It only changes when the owner asks for the capsule itself, and then `POWERED_BY`,
  this book and `tests/receipt-sizes.mjs` change together.
- The test draws three different receipts and fails unless the capsule is identical in all of them.

## 1. Tamil text: two sizes (the orange-box name is the one exception)
- **BIG = 46px** (`TEXT_BIG`): the temple name in the header, the title (இரசீது எண் - 1004), the orange box name and its amount.
- **NORMAL = 30px** (`TEXT_NORMAL`): all other Tamil: அருள்மிகு, the address line, the two temple lines, the tagline,
  the table labels and values, and the amount in words.
- No third Tamil size, ever. New text must pick BIG or NORMAL. **The one exception (owner decision 25 Dec): the income name in the orange box.** It keeps BIG (the amount's size) whenever it fits; only when it is too long for the room before the ₹ is it reduced, a pixel at a time, just as far as needed, never below NORMAL (30). Rule 5b.
- **Tamil never shrinks** (the only exception: a long orange-box title is reduced just enough to fit, never below 30, rule 5b). A long value wraps up to its row's lines; what does not fit is not printed. Never use `fitText` shrinking on Tamil.
- Not Tamil, so not bound by rule 1: the amount number in the orange box (it may shrink in the very rare crore case so it
  never touches the name) and the English "Powered by PearlFox" capsule (rule 0).

## 1b. One weight: nothing is bold
- Every text on the receipt (Tamil, digits, the amount, the capsule text) is **medium, weight 500** (`TEXT_WEIGHT`; owner request 25 Dec: "remove all bold").
  Use `TEXT_WEIGHT` for every `ctx.font` and every measure, so drawing and measuring always agree. No 600, 700 or 800.
- Both pages must load the weight: Noto Sans Tamil 500 and Poppins 500 (`function-expenses/index.html`, `functions-dashboard/index.html`).

## 2. Layout, top to bottom
1. Orange header band, centred, 3 rows: அருள்மிகு (NORMAL), ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில் (BIG),
   பங்களா தோட்டம், ஒமலூர், சேலம் மாவட்டம். (NORMAL, cream).
2. Two temple lines (NORMAL): `சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்,` and `மும்முடியர் குல தெய்வம்`.
3. Amma in the middle, Ganesha and Murugan beside her.
4. Tagline under the three gods (NORMAL, orange-red).
5. Title: `இரசீது எண் - <number>` (BIG), with an orange underline as wide as the title. No number: just `இரசீது எண்`.
6. Rounded table, four rows only: தேதி, பெயர், முகவரி, விழா. (The address label is just முகவரி, owner request 25 Dec; it was வீட்டு முகவரி.) (The receipt number is NOT a row.)
7. Orange box: name and amount, same size and weight (BIG). It is the LAST ROW of the table (owner request 25 Dec): it touches the last row (no gap), is as wide as the table, square on top and round at the bottom, inside the one table outline. Its colour and height (`BOX_H` 72, `BOX_H_TWO` 122) are unchanged. Its top is always the table's bottom.
8. Amount in words under the box (English, NORMAL, centred).
9. The fixed "Powered by PearlFox" capsule (rule 0), bottom right, edge in line with the box's right edge.

## 3. The table
- Rounded corners, thin lines between rows and between the two columns, tinted label column, no line under the last row.
- The first (label) column is as narrow as its longest label: it ends at 200px (`LABEL_COL_END`), the labels start 22px in, முகவரி is 93px wide, 22px free after it (owner request 25 Dec: "compact the first column"; it was 268px). The values got that room.
- Every row has equal space above and below its text (measured from the label and ONE fixed sample of value text, `VALUE_REF`, never the person's own text; see rule 15).
- Rows are a fixed height (rule 5b); no value makes a row taller.

## 4. Words and names
- The விழா row is always Tamil (`FUNCTION_WORDS_TA` for English names; Tamil names stay as typed; the year "(2027)" stays).
  A new kind of function needs its word added to that map.
- Spelling: **மும்முடியர்** (not மும்முடியர்கள்).
- The address row shows the person's `place` field, as typed.

## 5. Size of the picture
- 840px wide and 1173px tall, always (rule 000). No big empty gaps: when the owner says "compact", close gaps
  first, never shrink the 46 / 30 text.
- **840 is the narrowest width that keeps every Tamil line on one row** (owner decision 25 Dec). The widest lines: the temple name 714px at 46px
  (room 720px) and the first temple line 703px at 30px. Narrower than 840 means splitting those lines onto two rows, or smaller Tamil sizes.
- Phones show it through `receipt-fit.js` / `receipt-compact.css`; the Receipt View aspect ratio is in `receipt-view.css`.

## 5b. Fixed rows (owner request 25 Dec; the size never grows, rule 000)
- Every part has a FIXED height. How the text behaves when it is long:

  | Part | Room | When the text is longer |
  |---|---|---|
  | தேதி | 1 line | n/a (a date) |
  | பெயர் | **2 lines, always** (row 96px; a 1-line name sits in the middle) | the rest after line 2 is not printed (no dots) |
  | முகவரி | 1 line (town and city only, as typed in `place`) | the rest is not printed |
  | விழா | 1 line (`name (year)`; the `(year)` is dropped when the name already ends with that year) | the rest is not printed |
  | Orange box title | 1 line | the name may use ALL the room up to the amount, minus `AMOUNT_GAP` (30px) of padding before the ₹ (owner, 25 Dec), so the room follows THIS receipt's amount (about 511px for ₹100, 472 for ₹1,200, 447 for ₹12,345, 409 from ₹1,00,000). It keeps the amount's size (46) if it fits. If not, it is reduced one pixel at a time, just as far as needed, never below 30 (owner decision 25 Dec: "keep the same font size if possible; reduce only when the name is too long"). The room is never less than 400px: a crore amount shrinks its digits instead. Still too wide at 30: last words not printed. Test: `tests/receipt-title-room.mjs` |
  | English amount in words | 1 line | drawn a little smaller (English only; Tamil never shrinks) |
  | Amount (digits) | 1 line | shrinks in the very rare crore case |
  | A row with nothing in it (no address) | still drawn, empty | |

- To pay for the two-line name row (+42px) the other rows were tightened (`ROW_H` 54 to 48, 3 rows = 18px) and the Amma picture is 18px shorter (`ART_H` 370 to 352).
- Real data check (228 members, 25 Dec, first column 200px wide): 177 names fit 1 line, 51 need 2 lines, every place fits 1 line. No real name needs a third line.
- Test: `tests/receipt-limits.mjs`.

## 6. After every change
- Run `tests/receipt-sizes.mjs` (it draws three receipts and fails if any Tamil text is not 46 or 30px).
- Run `tests/receipt-one-size.mjs` and `tests/receipt-limits.mjs` (the size, and the 2-row / 1-row cuts), and `tests/receipt-labels-fixed.mjs` (the labels do not move).
- Also run the Receipt View suite and look at a normal, a Tamil-name, a no-number and a very long (crore + long address) sample.
- Bump the `?v=` of `receipt-image.js` everywhere it is loaded (`function-expenses/index.html`, `RV_SCRIPTS` in `receipt-view.js`)
  and of `receipt-view.js` in `functions-dashboard/index.html`.

## 12. What can change how a receipt looks
Receipts are drawn by ONE file, `receipt-image.js`, for every place (Accounts page, WhatsApp, save, print, Admin Receipt View). One change shows up everywhere.

**A. Our own code (changes the design for everybody). The design lock catches all of these.**
- `receipt-image.js`: any number (sizes, heights, spacing, radius, colours), `TEXT_WEIGHT`, `TEXT_BIG`, `TEXT_NORMAL`, `POWERED_BY`, `FUNCTION_WORDS_TA`, the receipt-title wording.
- `receipt-art.js` (the temple picture), `receipt-gods.js` (the side gods), the PearlFox logo picture file.
- `amount-words.js` (the English "Rupees ... Only" wording) and `money-format.js` (commas and the rupee sign).
- The fonts in the `<link>` lines of `function-expenses/index.html` and `functions-dashboard/index.html`: removing a weight (Noto Sans Tamil 500, Poppins 500) makes text fall back to a different look.

**B. The details of one receipt (the design AND the size stay; long text is cut or drawn smaller).**
- A long name wraps onto its second row; past 2 rows (name) or 1 row (address, event) the rest is not printed. The receipt never gets taller (rule 5b).
- A very big amount (crore and above): the digits shrink to fit the box; the Tamil text never shrinks.
- A long amount in words is drawn a little smaller on one line. A long box title (for example `பௌர்ணமி / முடி காணிக்கை`) is drawn at the smaller size on one line.
- No receipt number: the title is only "இரசீது எண்" (no dash, no number).
- A new function kind: any word not in `FUNCTION_WORDS_TA` shows in English in the விழா row. Add the Tamil word there.
- The address row shows the person's `place` field. Whatever is saved there is what is printed.

**C. Where it is drawn (same design, but the picture can look wrong).**
- The fonts did not load (offline, slow, blocked): the browser draws with another font, the widths change and lines may wrap differently. `loadReceiptFonts` waits for them, but a blocked font cannot be fixed by code.
- An old copy of a script kept by the browser (the `?v=` number was not bumped): some people see the old design. Bump `?v=` for `receipt-image.js` and `receipt-view.js` on every change.
- The Admin Receipt View preview shape (`aspect-ratio` in `receipt-view.css`) must match the real receipt height, or the placeholder jumps when the picture arrives.

**D. Never changes it**
- The browser, the phone, the screen size or zoom: the picture is always 840 pixels wide and only shown smaller.
- The member's phone number: it is not on the receipt.

## 13. Spacing, alignment and colour (owner approved the small design clean-up, 25 Dec)
- **One inset for rows:** `ROW_INSET` = 22px. The table labels AND the orange row's name (left) and amount (right edge) all sit this far in from the table's edges.
- **Even section gaps = 16px** (empty space between the inked parts): banner to temple lines, temple lines to the gods, tagline to the title, title (with its underline) to the table.
  Kept tight on purpose (owner requests): gods to the tagline 6px (`TAGLINE_BASELINE` 27, `TAGLINE_H` 37), underline to table 8px, orange box to the English words 7px. Fixed by rule 0: the capsule and the space under it.
  Measure the gaps with the empty-space scan idea (rows of the picture that are all cream) after any layout change.
- **Label colour** `muted` = `#7d6250`, contrast 4.9 to 1 on the tinted label column (it was 4.1 to 1).
- White text on the orange is large text (30px and 46px), which needs 3 to 1; it has 3.6 to 1 on the lighter end of the orange.

## 14. The A4 sheet and the copy label (owner request 25 Dec)

- Only the A4 print sheet (`receipt-sheet.js`) draws a copy label, by passing `copyLabel` to `renderReceiptBlob`: "கோவில் நிர்வாகம் நகல்" (Kovil copy) or "உறுப்பினர் நகல்" (member copy), left of the capsule, `TEXT_NORMAL`, never shrunk.
- A picture with no `copyLabel` (stored, WhatsApp, Admin Receipt View) is unchanged, so the design lock does not see the label.
- The capsule (Rule 0) never moves for the label. The label has its own room (`COPY_LABEL_MAX_W`).
- One sheet = two receipts, one per row, each printed twice (Kovil copy left, member copy right): four pictures, 100mm wide, about 140mm tall, on A4 with 5mm margins.
- Each picture sits in a fixed 100 x 142mm box (`.print-cell`), (a normal receipt is 100 x 140mm, so it fills it; this is only a safety margin). Tests: `tests/receipt-sheet-long.mjs`.
- Adding a receipt to the sheet counts as handing it out (Cancel turns into Close).
- Test: `tests/receipt-sheet.mjs`.
