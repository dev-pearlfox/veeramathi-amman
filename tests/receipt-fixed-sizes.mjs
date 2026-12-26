// RECEIPT_RULES.md rule 1 (owner request 25 Dec: "fix the font size"): every text on the receipt is drawn at the size DECIDED for it, with the REAL fonts, and the fixed
// words really fit their room. Reads the size from each fillText call, so it checks what is actually drawn, not what the code intends. Google is blocked (see receipt-samples.mjs).
// Change a number in FIXED only when the owner decides a new size; the design lock must be re-saved then.
import { browser, page, cases } from "./receipt-samples.mjs";
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const FIXED = [   // [what, the exact text, decided px, room in px]
  ["அருள்மிகு", "அருள்மிகு", 26, 720],
  ["temple name", "ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில்", 36, 720],
  ["temple address line 1", "பங்களா தோட்டம், காமராஜர் நகர், கோட்டமேட்டுப்பட்டி,", 22, 744],   // two lines since 27 Dec (owner request), 22px
  ["temple address line 2", "ஒமலூர், சேலம் மாவட்டம் - 636455.", 22, 744],
  ["community line 1", "சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்,", 26, 770],
  ["community line 2", "மும்முடியர் குல தெய்வம்", 26, 770],
  ["tagline", "குலதெய்வ வழிபாடு ! குலத்திற்கே மேம்பாடு !!", 26, 770],
  ["label தேதி", "தேதி", 26, 122], ["label பெயர்", "பெயர்", 26, 122], ["label முகவரி", "முகவரி", 26, 122], ["label விழா", "விழா", 26, 122],
  ["Powered by", "Powered by", 22, 400],
];
const r = await page.evaluate(async (cases) => {
  await loadReceiptFonts();
  const faces = [...document.fonts].filter((f) => f.family.includes("Receipt ")).map((f) => f.family + " " + f.status);
  const spy = [], real = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, x, y, ...a) { spy.push({ t, px: +this.font.match(/(\d+(?:\.\d+)?)px/)[1], font: this.font, w: this.measureText(t).width }); return real.call(this, t, x, y, ...a); };
  const runs = [];
  for (const d of cases) { spy.length = 0; await renderReceiptBlob(d); runs.push(spy.slice()); }
  CanvasRenderingContext2D.prototype.fillText = real;
  return { faces, runs, consts: { LABEL_COL_END, TABLE_X, ROW_INSET }, table: { ...RECEIPT_SIZES }, frozen: Object.isFrozen(RECEIPT_SIZES), poweredBy: POWERED_BY.px };
}, cases);

// THE CONSTANT TABLE (Heart Rule, owner decision 25 Dec): a separate copy of every size. If RECEIPT_SIZES in receipt-image.js is edited, this fails until the owner has decided
// and this copy is changed on purpose.
const DECIDED = { bannerTop: 26, templeName: 36, templeAddress: 22, community: 26, tagline: 26, title: 36, tableLabel: 26, tableValue: 26, boxName: 36, boxNameMin: 30, amount: 36, words: 26, copyLabel: 30 };
ok(JSON.stringify(r.table) === JSON.stringify(DECIDED), `RECEIPT_SIZES is exactly the decided table (${JSON.stringify(r.table)})`);
ok(r.frozen, "RECEIPT_SIZES is frozen (nothing can change a size while the page runs)");
ok(r.poweredBy === 22, `Powered by is 22px (POWERED_BY.px = ${r.poweredBy})`);
ok(r.faces.length === 6 && r.faces.every((f) => f.endsWith("loaded")), `all 6 receipt font files are loaded from the project with Google blocked (${r.faces.length})`);
ok(r.runs.every((run) => run.every((s) => /^500 [\d.]+px "Receipt (Tamil|Poppins)"/.test(s.font))), "every text is drawn in the receipt's own fonts, never a fallback or Google font");
ok(r.consts.LABEL_COL_END - r.consts.TABLE_X - r.consts.ROW_INSET - 16 === 122, "the label room used by this test (122px) is the code's real label room");

r.runs.forEach((run, i) => {
  for (const [what, text, px, room] of FIXED) {
    const s = run.find((x) => x.t === text);
    if (!s) { if (!what.startsWith("label")) ok(false, `case ${i + 1}: ${what} is drawn`); continue; }
    ok(s.px === px, `case ${i + 1}: ${what} is exactly ${px}px (drawn ${s.px}px)`);
    ok(s.w <= room, `case ${i + 1}: ${what} fits its room (${Math.round(s.w)} of ${room}px)`);
  }
  const title = run.find((x) => x.t.startsWith("இரசீது எண்"));
  if (title) { ok(title.px === 36, `case ${i + 1}: title is 36px (drawn ${title.px}px)`); ok(title.w <= 680, `case ${i + 1}: title fits its room (${Math.round(title.w)} of 680px)`); }
  const amountAt = run.findIndex((x) => /₹/.test(x.t)), boxName = run[amountAt - 1], amount = run[amountAt];   // the orange-box name is drawn just before the amount
  ok(amount.px === 36, `case ${i + 1}: the amount is 36px (drawn ${amount.px}px)`);
  ok(boxName.px <= 36 && boxName.px >= 30, `case ${i + 1}: the orange-box name is 36px, or smaller (never below 30) when too long (drawn ${boxName.px}px)`);
  const words = run.find((x) => /^Rupees/.test(x.t));
  ok(words && words.px <= 26 && words.px >= 12 && words.w <= 720, `case ${i + 1}: the English words are 26px, or smaller only to stay on ONE line for a big amount (drawn ${words && words.px}px, ${words && Math.round(words.w)} of 720px)`);
  if (cases[i].amount < 50000) ok(words.px === 26, `case ${i + 1}: a normal amount (${cases[i].amount}) has the English words at exactly 26px`);
  const values = run.filter((x) => x !== boxName && !FIXED.some(([, t]) => t === x.t) && !/^Rupees/.test(x.t) && !/^இரசீது/.test(x.t) && !/₹/.test(x.t));
  ok(values.length > 0 && values.every((x) => x.px === 26), `case ${i + 1}: the row values are 26px (${values.map((x) => x.px).join(", ")})`);
});
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
