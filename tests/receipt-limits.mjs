// Heart Rule "ONE SIZE" (RECEIPT_RULES.md rules 000 and 5b): the receipt is ALWAYS 840 x 1173, whatever it says. Long text is cut or drawn smaller, never taller.
// Run like the other receipt tests (site on localhost:8099, Playwright from the test folder).
import { browser, page } from "./receipt-samples.mjs";
const base = { name: "சோதனை நபர்", place: "Test Street 3", amount: 1200, receipt: "1004", festival: "Thai Thiruvizha (2027)", date: "03/01/2027", title: "" };
const longName = "Test Person Longname Fourthson and Test Person Longname Fifthson";
const cases = {
  "normal": {},
  "name that needs 2 rows": { name: longName },
  "name that needs 5 rows (the rest is cut)": { name: longName + " plus Test Person Longname Sixthson and Test Person Longname Seventhson and more" },
  "very long address (cut to 1 row)": { place: "Test Apartments Block 12 Flat 304, Test Long Street Name Extension, Testcity Testdistrict" },
  "no address": { place: "" },
  "no name": { name: "" },
  "event Pournami & Paramaripu": { festival: "Pournami & Paramaripu 2027 (2027)" },
  "very long event (cut to 1 row)": { festival: "Pournami & Paramaripu Special Abishekam Festival Seven Eight Nine Ten Eleven 2027 (2027)" },
  "box title திருப்பணி நன்கொடை": { title: "திருப்பணி நன்கொடை" },
  "box title பௌர்ணமி / முடி காணிக்கை": { title: "பௌர்ணமி / முடி காணிக்கை" },
  "box title far too long (last words cut)": { title: "பௌர்ணமி / முடி காணிக்கை மற்றும் சிறப்பு அபிஷேகம் நன்கொடை" },
  "amount 12,345 (long words)": { amount: 12345 },
  "amount 9,99,999": { amount: 999999 },
  "amount 1,00,00,000 (crore)": { amount: 10000000 },
  "everything long together": { name: longName, festival: "Pournami & Paramaripu 2027 (2027)", title: "பௌர்ணமி / முடி காணிக்கை", amount: 12345 },
};
const heights = await page.evaluate(async (list) => Promise.all(list.map(async (d) => { const b = await createImageBitmap(await renderReceiptBlob(d)); return [b.width, b.height]; })), Object.values(cases).map((v) => ({ ...base, ...v })));
let pass = 0, fail = 0;
Object.keys(cases).forEach((k, i) => { const [w, h] = heights[i], good = w === 840 && h === 1173; console.log((good ? "PASS " : "FAIL ") + w + " x " + h + "  " + k); good ? pass++ : fail++; });
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
