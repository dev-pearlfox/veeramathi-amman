// RECEIPT_RULES.md rule 1 (owner request 25 Dec: "fix the font size"): every text on the receipt is drawn at the size DECIDED for it, with the REAL fonts, and the fixed
// words really fit their room. Reads the size from each fillText call, so it checks what is actually drawn, not what the code intends. Google is blocked (see receipt-samples.mjs).
// Change a number in FIXED only when the owner decides a new size; the design lock must be re-saved then.
import { browser, page, cases } from "./receipt-samples.mjs";
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const FIXED = [   // [what, the exact text, decided px, room in px]
  ["அருள்மிகு", "அருள்மிகு", 30, 720],
  ["temple name", "ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில்", 36, 720],
  ["temple address", "பங்களா தோட்டம், ஒமலூர், சேலம் மாவட்டம்.", 30, 704],
  ["community line 1", "சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்,", 26, 770],
  ["community line 2", "மும்முடியர் குல தெய்வம்", 26, 770],
  ["tagline", "குலதெய்வ வழிபாடு ! குலத்திற்கே மேம்பாடு !!", 30, 770],
  ["label தேதி", "தேதி", 30, 122], ["label பெயர்", "பெயர்", 30, 122], ["label முகவரி", "முகவரி", 30, 122], ["label விழா", "விழா", 30, 122],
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
  return { faces, runs, consts: { LABEL_COL_END, TABLE_X, ROW_INSET } };
}, cases);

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
  if (title) ok(title.px === 46, `case ${i + 1}: title is 46px (drawn ${title.px}px)`);
  const values = run.filter((x) => x.px !== 46 && !FIXED.some(([, t]) => t === x.t) && !/^Rupees/.test(x.t) && !/^இரசீது/.test(x.t) && !/₹/.test(x.t));
  ok(values.length > 0 && values.every((x) => x.px === 30), `case ${i + 1}: the row values are 30px (${values.map((x) => x.px).join(", ")})`);
});
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
