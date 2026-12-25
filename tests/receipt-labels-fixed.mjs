// Heart Rule (RECEIPT_RULES.md rule 15): the labels (தேதி, பெயர், முகவரி, விழா) and the first column NEVER move or change, whatever the receipt says.
// Draws receipts with different names, places, events and dates (all one-line, so the same height) and compares the label column pixel by pixel.
import { browser, page } from "./receipt-samples.mjs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const base = { date: "03/01/2027", festival: "Thai Thiruvizha - 2027", title: "" };
const variants = [
  { ...base, name: "சோதனை நபர்", place: "Test Street 3, Testcity", amount: 1200, receipt: "1004" },
  { ...base, name: "மனோஜ் குமார் ரவி", place: "Sample Nagar", amount: 25000, receipt: "2371", date: "17/05/2028", festival: "Pournami & Paramaripu", title: "உண்டியல்" },
  { ...base, name: "ஆ. கணேசன்", place: "Salem", amount: 5100, receipt: "8802", date: "29/11/2030", festival: "Aadi Thiruvizha (2030)", title: "திருப்பணி" },
  { ...base, name: "இரா. சுரேஷ்", place: "Omalur", amount: 3000, receipt: "3195", date: "08/02/2029", festival: "Karthigai Deepam", title: "கட்டளை" },
  { ...base, name: "கு. செல்வம்", place: "Gugai Tamilnadu", amount: 9400, receipt: "5683", date: "21/09/2031", festival: "Panguni Uthiram", title: "" },
];
const r = await page.evaluate(async (list) => {
  const load = (blob) => createImageBitmap(blob);
  const bmps = await Promise.all(list.map(async (d) => load(await renderReceiptBlob(d))));
  const H = bmps[0].height, same = bmps.every((b) => b.height === H);
  const LABEL_X0 = 62, LABEL_X1 = 198, TABLE_Y0 = 762, TABLE_Y1 = 968;   // inside the first column (60..200) and the four table rows (the orange box under them has its own changing title)
  const strip = (b) => { const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; const x = c.getContext("2d"); x.drawImage(b, 0, 0); return x.getImageData(LABEL_X0, TABLE_Y0, LABEL_X1 - LABEL_X0, TABLE_Y1 - TABLE_Y0).data; };
  const first = strip(bmps[0]); let diff = 0;
  bmps.slice(1).forEach((b) => { const d = strip(b); for (let i = 0; i < d.length; i++) if (d[i] !== first[i]) diff++; });
  return { same, diff, n: list.length, H };
}, variants);
ok(r.same, "the " + r.n + " test receipts are the same height (" + r.H + ")");
ok(r.diff === 0, "the label column is IDENTICAL on all " + r.n + " receipts (" + r.diff + " differing values)");
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
