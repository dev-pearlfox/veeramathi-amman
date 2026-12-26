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
${S("../function-rules.js")}${S("../money-format.js")}${S("amount-words.js")}${S("receipt-image.js", "20270101v")}${S("receipt-folder.js")}${S("receipt-pick.js")}${S("receipt-all.js")}${S("receipt.js", "20270101a")}${S("receipt-sheet.js", "20270101b")}` }));
await page.goto("http://localhost:8099/function-expenses/static-box.html", { waitUntil: "load" });
await page.evaluate(() => {
  window.mk = (name, no, amt) => { const tr = document.createElement("tr");
    tr.innerHTML = `<input class="f-name" value="${name}"><input class="f-place" value="Test Street 3"><input class="f-mobile" value="9000000001"><input class="f-receipt" value="${no}"><input type="checkbox" class="f-santha-check" data-amount="${amt}">`;
    document.getElementById("rows").appendChild(tr); return tr; };
  window.rows = [mk("சோதனை நபர் ஒன்று", "1001", 1200), mk("சோதனை நபர் இரண்டு", "1002", 500), mk("சோதனை நபர் மூன்று", "1003", 300), mk("சோதனை நபர் நான்கு", "", 300)];
});

await page.evaluate(() => {
  const base = { date: "03/01/2027", title: "", mobile: "", receipt: "" };
  sheetTray.push({ row: null, data: { ...base, receipt: "1011", amount: 1200, name: "சோதனை நபர் சுப்பிரமணியன் இராமசாமி கவுண்டர் மற்றும் குடும்பத்தினர்", place: "Test Apartments Block 12 Flat 304, Test Long Street Name Extension, Testcity", festival: "பௌர்ணமி மற்றும் பராமரிப்பு சிறப்பு பூஜை திருவிழா - 2027" } });
  sheetTray.push({ row: null, data: { ...base, receipt: "1012", amount: 12345678, name: "Test Person Longname Fourthson and Test Person Longname Fifthson", place: "Test Street 3", festival: "Pournami & Paramaripu Special Abishekam Festival 2027 - 2027", title: "மொத்த நன்கொடை மற்றும் சிறப்பு உண்டியல்" } });
  window.print = () => { window.printedHtml = 1; };
});
await page.evaluate(() => printReceiptSheet()); await page.waitForFunction(() => window.printedHtml);
await page.emulateMedia({ media: "print" });
const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
fs.writeFileSync("/tmp/sheet-long.pdf", pdf);
const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
console.log((pages === 1 ? "PASS" : "FAIL") + " long names and a long event name: the A4 sheet is ONE page (pages: " + pages + ")");
console.log("errors:", errs.join(";") || "none");
await browser.close();
