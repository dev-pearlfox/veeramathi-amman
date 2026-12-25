// Orange box (RECEIPT_RULES.md rules 1 and 5b, owner decision 25 Dec): the income name keeps the SAME size as the amount (46) whenever it fits the room before the rupee sign
// (minus a little padding); only when it is too long is the size reduced, one pixel at a time, just as far as needed, never below 30. Same run rules as the other receipt tests.
import { browser, page } from "./receipt-samples.mjs";
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const r = await page.evaluate(async () => {
  await loadReceiptFonts();
  const c = document.createElement("canvas").getContext("2d");
  const room = (amount) => Math.max(NAME_MIN_ROOM, RECEIPT_W - 2 * (TABLE_X + ROW_INSET) - amountWidth(c, { amount }) - AMOUNT_GAP);
  const box = (title, amount) => { const b = amountBox(c, { title, amount }), t = title || "தலைக்கட்டு வரி";
    return { px: b.px, whole: b.lines[0] === t, fits: labelWidth(c, b.lines[0], b.px) <= room(amount), oneMoreFits: b.px < 46 && labelWidth(c, b.lines[0], b.px + 1) <= room(amount) }; };
  const TIR = "திருப்பணி நன்கொடை", PAU = "பௌர்ணமி / முடி காணிக்கை";
  return { gap: AMOUNT_GAP, tirSmall: box(TIR, 1200), tirMid: box(TIR, 12345), tirLakh: box(TIR, 100000), def: box("", 100000), short: box("நன்கொடை", 100000), pauSmall: box(PAU, 100), pauLakh: box(PAU, 100000),
    crore: box(PAU, 10000000), huge: box("அருள்மிகு வீரமாத்தி அம்மன் கோவில் திருப்பணி கோபுர கட்டுமான சிறப்பு நிதி", 1200) };
});
const between = (x) => x.px > 30 && x.px < 46;
ok(r.tirSmall.px === 46, "திருப்பணி நன்கொடை keeps the amount's size (46) when it fits (₹1,200)");
ok(r.def.px === 46 && r.short.px === 46, "தலைக்கட்டு வரி and நன்கொடை keep 46 even at ₹1,00,000");
ok(between(r.tirMid) && r.tirMid.fits && !r.tirMid.oneMoreFits, `at ₹12,345 it is reduced only as much as needed (${r.tirMid.px}px, one pixel bigger would not fit)`);
ok(between(r.tirLakh) && r.tirLakh.fits && !r.tirLakh.oneMoreFits, `at ₹1,00,000 it is reduced only as much as needed (${r.tirLakh.px}px, one pixel bigger would not fit)`);
ok(between(r.pauSmall) && r.pauSmall.whole && r.pauSmall.fits && !r.pauSmall.oneMoreFits, `பௌர்ணமி / முடி காணிக்கை at ₹100: ${r.pauSmall.px}px, whole, just fits`);
ok(r.pauLakh.px >= 30 && r.pauLakh.whole && r.pauLakh.fits, `பௌர்ணமி / முடி காணிக்கை at ₹1,00,000: ${r.pauLakh.px}px, whole, never below 30`);
ok(r.crore.px >= 30 && r.crore.whole, "a crore amount does not cut the name (the amount digits shrink instead)");
ok(r.huge.px === 30 && !r.huge.whole, "a name too long even at 30 loses its last words, never goes below 30");
ok(r.gap >= 20, `there is padding before the rupee sign (AMOUNT_GAP ${r.gap}px)`);
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
