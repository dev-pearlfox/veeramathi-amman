// Heart Rule "ONE SIZE" (RECEIPT_RULES.md rule 000): the receipt picture is ALWAYS 840 x 1173 for everything (WhatsApp, Save, Print, A4 sheet, Admin).
// Run like the other receipt tests (the site served on localhost:8099, Playwright from the test folder). REPO=<site folder> if this file is a copy.
const ROOT = process.env.REPO || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { browser, page, cases } from "./receipt-samples.mjs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const info = await page.evaluate(async (list) => {
  const size = async (d) => { const b = await createImageBitmap(await renderReceiptBlob(d)); return [b.width, b.height]; };
  const base = { name: "சோதனை நபர்", place: "Test Street 3", amount: 1200, receipt: "1004", festival: "Thai Thiruvizha (2027)", date: "03/01/2027", title: "" };
  return { params: renderReceiptBlob.length, plain: await size(base), kovil: await size({ ...base, copyLabel: "கோவில் நிர்வாகம் நகல்" }), member: await size({ ...base, copyLabel: "உறுப்பினர் நகல்" }), nonumber: await size({ ...base, receipt: "" }), all: await Promise.all(list.map(size)) };
}, cases);
ok(info.params === 1, "the picture function takes only the details: no size or scale can be passed to it");
ok(info.plain[0] === 840 && info.plain[1] === 1173, "a normal receipt is 840 x 1173 (got " + info.plain.join(" x ") + ")");
ok(info.kovil.join() === info.plain.join() && info.member.join() === info.plain.join(), "the A4 copy labels do not change the picture size");
ok(info.all.every(([w]) => w === 840), "every sample is 840 wide");
ok(info.all.every(([, h]) => h === 1173), "every sample is exactly 1173 tall (" + info.all.map((s) => s[1]).join(", ") + ")");
const files = [...fs.readdirSync(path.join(ROOT, "function-expenses")).filter((f) => f.endsWith(".js")).map((f) => "function-expenses/" + f), "functions-dashboard/receipt-view.js"];
const src = files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8")]);
const calls = src.flatMap(([f, s]) => (s.match(/renderReceiptBlob\([^)]*\)/g) || []).map((c) => [f, c])).filter(([f, c]) => !/function renderReceiptBlob|^renderReceiptBlob\(d\)$/.test(c) && f !== "function-expenses/receipt-image.js");
ok(calls.every(([, c]) => !/,/.test(c.replace(/\{[^}]*\}/g, ""))), "nobody calls renderReceiptBlob with a second argument (" + calls.length + " calls checked)");
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
