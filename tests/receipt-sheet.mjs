// A4 sheet tray test (static page: the real receipt box + receipt-sheet.js, fake rows; not the real login or a real printer)
import { chromium } from "playwright-core";
import fs from "fs";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const S = (f, v) => `<script src="${f}${v ? "?v=" + v : ""}" defer></script>`;
await page.route("**/function-expenses/static-box.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8>
<link rel=stylesheet href="style.css"><link rel=stylesheet href="receipt.css"><link rel=stylesheet href="receipt-carousel.css"><link rel=stylesheet href="receipt-sheet.css">
<div id=print-sheet></div><div id=rows></div>
<script>var functionsList=[{id:1,name:"Thai Thiruvizha",year:2027}], selectedFunctionId=1; var checkReceiptDuplicate=()=>{}; var memberForName=()=>null; var incomeReceiptDetails=()=>({}); var paidDateText=()=>""; var incomePersonOf=()=>null;</script>
${S("../function-rules.js")}${S("../money-format.js")}${S("amount-words.js")}${S("receipt-image.js", "20270101v")}${S("receipt-folder.js")}${S("receipt-pick.js")}${S("receipt-all.js")}${S("receipt.js", "20270101a")}${S("receipt-sheet.js", "20270101a")}` }));
await page.goto("http://localhost:8099/function-expenses/static-box.html", { waitUntil: "load" });
await page.evaluate(() => {
  window.mk = (name, no, amt) => { const tr = document.createElement("tr");
    tr.innerHTML = `<input class="f-name" value="${name}"><input class="f-place" value="Test Street 3"><input class="f-mobile" value="9000000001"><input class="f-receipt" value="${no}"><input type="checkbox" class="f-santha-check" data-amount="${amt}">`;
    document.getElementById("rows").appendChild(tr); return tr; };
  window.rows = [mk("சோதனை நபர் ஒன்று", "1001", 1200), mk("சோதனை நபர் இரண்டு", "1002", 500), mk("சோதனை நபர் மூன்று", "1003", 300), mk("சோதனை நபர் நான்கு", "", 300)];
});
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const txt = (id) => page.$eval("#" + id, (e) => e.textContent), dis = (id) => page.$eval("#" + id, (e) => e.disabled);
const open = (i, undo) => page.evaluate(([i, u]) => { openReceiptBox(rows[i], u ? () => { window.undone = true; } : null); }, [i, undo]);
const waitPic = () => page.waitForFunction(() => document.getElementById("receipt-img")?.src?.startsWith("blob:"));

await open(0, true); await waitPic();
ok(await txt("sheet-add") === "Add to A4 sheet" && !(await dis("sheet-add")) && await dis("sheet-print"), "receipt 1001 open: Add on, Print A4 off");
ok(await txt("receipt-close") === "Cancel", "Cancel still says Cancel before adding");
await page.click("#sheet-add"); await page.waitForTimeout(300);
ok(await txt("sheet-add") === "Remove from A4 sheet" && !(await dis("sheet-print")) && (await txt("sheet-print")) === "Print A4 sheet (1)", "after Add: Remove shown, Print A4 sheet (1)");
ok(await txt("receipt-close") === "Close", "adding turns Cancel into Close (a payment cannot be taken back)");
await page.click("#sheet-add"); ok(await dis("sheet-print"), "Remove empties the tray");
await page.click("#sheet-add"); await page.waitForTimeout(200); await page.click("#receipt-close");
await open(1, false); await waitPic(); await page.click("#sheet-add"); await page.waitForTimeout(200);
ok((await txt("sheet-print")) === "Print A4 sheet (2)", "second person's receipt joins the same tray (2 waiting)");
await page.click("#receipt-close"); await open(2, false); await waitPic();
ok(await dis("sheet-add") && /full/.test(await txt("sheet-note")), "third receipt: Add is off, note says the sheet is full");
await page.click("#receipt-close"); await open(3, false); await page.waitForTimeout(300);
ok(await dis("sheet-add"), "a receipt with no number cannot be added");
await page.click("#receipt-close"); await open(0, false); await waitPic();
let printed = null; await page.evaluate(() => { window.print = () => { window.printedHtml = document.getElementById("print-sheet").innerHTML; }; });
await page.click("#sheet-print"); await page.waitForFunction(() => window.printedHtml);
const info = await page.evaluate(() => { const imgs = [...document.querySelectorAll("#print-sheet img")]; return { n: imgs.length, sizes: imgs.map((i) => i.naturalWidth + "x" + i.naturalHeight) }; });
ok(info.n === 4, "print sheet holds 4 pictures: " + info.sizes.join(" "));
ok((await dis("sheet-print")), "tray is empty after printing");
await page.emulateMedia({ media: "print" });
const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
fs.writeFileSync("/tmp/sheet-test.pdf", pdf);
ok(pages === 1, "the A4 sheet is ONE page in the print layout (pages found: " + pages + ")");
const mm = await page.$$eval("#print-sheet img", (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left / 96 * 25.4), Math.round(r.top / 96 * 25.4), Math.round(r.width / 96 * 25.4), Math.round(r.height / 96 * 25.4)]; }));
console.log("picture boxes mm (left, top, w, h):", JSON.stringify(mm));
ok(errs.length === 0, "no page errors " + errs.join(";"));
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
