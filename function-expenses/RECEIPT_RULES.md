# RECEIPT RULE BOOK (function-expenses/receipt-image.js)

**A Heart Rule.** The receipt picture always follows this book. Change a rule only when the owner says so, then change
this file, the code and `tests/receipt-sizes.mjs` together. Say "Warning: Heart Logic" first.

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

## 1. Tamil text: two sizes only
- **BIG = 46px** (`TEXT_BIG`): the temple name in the header, the title (இரசீது எண் - 1004), the orange box name and its amount.
- **NORMAL = 30px** (`TEXT_NORMAL`): all other Tamil: அருள்மிகு, the address line, the two temple lines, the tagline,
  the table labels and values, and the amount in words.
- No third Tamil size, ever. New text must pick BIG or NORMAL.
- **Tamil never shrinks.** A long value wraps onto more lines and only its own row grows. Never use `fitText` shrinking on Tamil.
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
6. Rounded table, four rows only: தேதி, பெயர், வீட்டு முகவரி, விழா. (The receipt number is NOT a row.)
7. Orange box: name and amount, same size and weight (BIG). It is the LAST ROW of the table (owner request 25 Dec): it touches the last row (no gap), is as wide as the table, square on top and round at the bottom, inside the one table outline. Its colour and height (`BOX_H` 72, `BOX_H_TWO` 122) are unchanged. Its top is always the table's bottom.
8. Amount in words under the box (English, NORMAL, centred).
9. The fixed "Powered by PearlFox" capsule (rule 0), bottom right, edge in line with the box's right edge.

## 3. The table
- Rounded corners, thin lines between rows and between the two columns, tinted label column, no line under the last row.
- Label column is narrow (about 208px); it only has to hold வீட்டு முகவரி.
- Every row has equal space above and below its text (measured from the real ink).
- Rows are a fixed height; a long value makes only its own row taller.

## 4. Words and names
- The விழா row is always Tamil (`FUNCTION_WORDS_TA` for English names; Tamil names stay as typed; the year "(2027)" stays).
  A new kind of function needs its word added to that map.
- Spelling: **மும்முடியர்** (not மும்முடியர்கள்).
- The address row shows the person's `place` field, as typed.

## 5. Size of the picture
- 840px wide, compact in height (about 1183px for a normal receipt). No big empty gaps: when the owner says "compact", close gaps
  first, never shrink the 46 / 30 text.
- **840 is the narrowest width that keeps every Tamil line on one row** (owner decision 25 Dec). The widest lines: the temple name 714px at 46px
  (room 720px) and the first temple line 703px at 30px. Narrower than 840 means splitting those lines onto two rows, or smaller Tamil sizes.
- Phones show it through `receipt-fit.js` / `receipt-compact.css`; the Receipt View aspect ratio is in `receipt-view.css`.

## 6. After every change
- Run `tests/receipt-sizes.mjs` (it draws three receipts and fails if any Tamil text is not 46 or 30px).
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

**B. The details of one receipt (the layout grows or shrinks by itself; the design stays).**
- A long name or long address wraps onto more lines, and only that table row grows, so the receipt gets taller.
- A very big amount (crore and above): the digits shrink to fit the box; the Tamil text never shrinks.
- A long amount in words wraps to two lines. A long box title (for example the two-line income name) makes the orange box taller.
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
- **Even section gaps = 16px** (empty space between the inked parts): banner to temple lines, temple lines to the gods, gods to the tagline, tagline to the title, title (with its underline) to the table.
  Kept tight on purpose (owner requests): underline to table 8px, orange box to the English words 7px. Fixed by rule 0: the capsule and the space under it.
  Measure the gaps with the empty-space scan idea (rows of the picture that are all cream) after any layout change.
- **Label colour** `muted` = `#7d6250`, contrast 4.9 to 1 on the tinted label column (it was 4.1 to 1).
- White text on the orange is large text (30px and 46px), which needs 3 to 1; it has 3.6 to 1 on the lighter end of the orange.

