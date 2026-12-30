// COUNTER PRINT (owner idea 28 Dec 2026): a pre-printed receipt FORM (made once by a press, see counter-form.js) and a rented black-only printer that prints just the
// changing words on it, at the counter. SEPARATE AND REMOVABLE: it never changes the colour receipt picture (receipt-image.js) that WhatsApp, Save and Print use.
// To remove it, see RECEIPT_RULES.md "Counter print".
//
// THIS FILE is the ONLY place that says where each word goes. The numbers are in the receipt picture's own pixels (840 wide, 100 mm on paper), copied from
// receipt-image.js ON PURPOSE and not read from it: forms already printed by the press can never change, so if the colour receipt's layout is ever changed, these
// numbers must NOT follow it silently. tests/counter-print.mjs compares them with receipt-image.js and fails when the two stop agreeing (then: new forms, or leave as is).
// Nothing here is drawn.

const COUNTER_PX = Object.freeze({ w: 840, h: 1173 });   // one form, as the colour receipt picture: RECEIPT_W and the height every receipt has
const COUNTER_MM_PER_PX = 100 / COUNTER_PX.w;             // 100 mm wide on paper
const COUNTER_FORM = Object.freeze({ w: 100, h: COUNTER_PX.h * COUNTER_MM_PER_PX });
// One printed page = ONE receipt: the Kovil copy (left) and the member copy (right) side by side on an A5 landscape page (210 x 148 mm), centred.
// The press prints two such strips on one A4 sheet and the shop cuts it in half.
const COUNTER_PAGE = Object.freeze({ w: 210, h: 148, forms: Object.freeze([0, 1].map((i) => Object.freeze({ x: 5 + i * 100, y: (148 - COUNTER_FORM.h) / 2 }))) });
const COUNTER_COPY_LABELS = Object.freeze(["கோவில் நிர்வாகம் நகல்", "உறுப்பினர் நகல்"]);   // the same words as receipt-sheet.js; kept here so either feature can be removed alone

// The receipt picture's own numbers (px). `top` of the table = ROWS_Y + TEMPLE_H - 42 - ART_TRIM in receipt-image.js.
const COUNTER_PICTURE = Object.freeze({
  tableTop: 739, rowHeights: Object.freeze({ date: 48, name: 90, place: 48, festival: 48 }), valueX: 244, valueW: 512, boxH: 72, boxSide: 82,   // boxSide: where the name and the amount start (TABLE_X + ROW_INSET)
  tableValuePx: 26, titlePx: 36, titleBaseline: 712, boxPx: 36, wordsPx: 26, wordsH: 48, copyPx: 30, copyW: 380, copyBaseline: 1119,
});

// One field: a box (px, then mm) with the text size in pt and how many lines it may hold.
// whole: true = this text may NEVER lose a word (the number, the date, the amount in figures and in words): too long, it shrinks, and if it cannot fit even then, nothing is printed.
// The others (name, address, function, the box's title) lose their last words, as on the colour receipt.
const counterBox = (xPx, yPx, wPx, hPx, textPx, lines, align, whole = false) => Object.freeze({
  x: xPx * COUNTER_MM_PER_PX, y: yPx * COUNTER_MM_PER_PX, w: wPx * COUNTER_MM_PER_PX, h: hPx * COUNTER_MM_PER_PX,
  pt: textPx * COUNTER_MM_PER_PX * 72 / 25.4, lines, align, whole,
});

function counterBuildFields() {
  const P = COUNTER_PICTURE, W = COUNTER_PX.w, fields = {};
  let y = P.tableTop;
  for (const [key, h] of Object.entries(P.rowHeights)) { fields[key] = counterBox(P.valueX, y, P.valueW, h, P.tableValuePx, key === "name" ? 2 : 1, "left", key === "date"); y += h; }
  const boxTop = y, amountW = 280, side = W - P.boxSide;   // the orange box starts where the last row ends
  fields.title = counterBox(P.boxSide, boxTop, side - P.boxSide - amountW, P.boxH, P.boxPx, 1, "left");
  fields.amount = counterBox(side - amountW, boxTop, amountW, P.boxH, P.boxPx, 1, "right", true);
  fields.words = counterBox(60, boxTop + P.boxH, W - 120, P.wordsH, P.wordsPx, 2, "center", true);   // two lines allowed: a long amount wraps (at 6 pt or more) instead of shrinking past reading
  fields.copy = counterBox(P.boxSide, P.copyBaseline - 28, P.copyW, 36, P.copyPx, 1, "left");
  fields.number = counterBox(548, P.titleBaseline - 35, 170, 50, P.titlePx, 1, "left", true);   // the receipt number, after the printed "இரசீது எண்": that label is 229.7 px wide, centred on 420, so it ends at x=534.9 (measured, 36px Noto Sans Tamil). Its y is 3 px lower than the box centred on the title baseline: measured, the digits then sit level with the colour receipt's own digits
  return Object.freeze(fields);
}
const COUNTER_FIELDS = counterBuildFields();
