// COUNTER PRINT test (function-expenses/counter-*.js): the real receipt box + the real counter files on a static page with FAKE rows (made-up people), headless Chromium.
// It proves the page is built, black-only, fitted and sized right; it can NOT prove the words land on a real printed form: that needs the real printer (the alignment test sheet).
// Run: server on port 8099 (python3 -m http.server 8099 from the repo root), then  node tests/counter-print.mjs
import { chromium } from "playwright-core";
import fs from "fs";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const S = (f, v) => `<script src="${f}${v ? "?v=" + v : ""}" defer></script>`;
const base = (withCounter) => `<!doctype html><meta charset=utf-8>
<link rel=stylesheet href="style.css"><link rel=stylesheet href="receipt.css"><link rel=stylesheet href="receipt-carousel.css">${withCounter ? '<link rel=stylesheet href="counter-print.css">' : ""}
<div id=print-sheet></div><div id=rows></div>
<script>var functionsList=[{id:1,name:"Thai Thiruvizha",year:2027}], selectedFunctionId=1; var checkReceiptDuplicate=()=>{}; var memberForName=()=>null; var incomeReceiptDetails=()=>({}); var paidDateText=()=>""; var incomePersonOf=()=>null;</script>
${S("../function-rules.js")}${S("../money-format.js")}${S("amount-words.js")}${S("receipt-image.js")}${S("receipt-folder.js")}${S("receipt-pick.js")}${S("receipt-all.js")}${S("receipt.js")}${withCounter ? S("counter-layout.js") + S("counter-form.js") + S("counter-print.js") : ""}`;

async function open(withCounter) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.route("**/function-expenses/static-counter.html", (r) => r.fulfill({ contentType: "text/html", body: base(withCounter) }));
  await page.goto("http://localhost:8099/function-expenses/static-counter.html", { waitUntil: "load" });
  await page.evaluate(() => {
    window.mk = (name, place, no, amt) => { const tr = document.createElement("tr");
      tr.innerHTML = `<input class="f-name" value="${name}"><input class="f-place" value="${place}"><input class="f-mobile" value="9000000001"><input class="f-receipt" value="${no}"><input type="checkbox" class="f-santha-check" data-amount="${amt}" checked>`;
      document.getElementById("rows").appendChild(tr); return tr; };
    window.rows = [mk("சோதனை நபர் ஒன்று", "Test Street 3", "1001", 1200), mk("", "", "", 300),
      mk("Test Person Longname Fourthson and Test Person Longname Fifthson and Test Person Longname Sixthson", "Test Apartments Block 12 Flat 304, Test Long Street Name Extension, Testcity Testdistrict Testland", "1003", 12345678), mk("x", "Test Street 3", "1004", 100)];
    rows[3].querySelector(".f-name").value = "<img src=x onerror=window.pwned=1> & Co";   // typed by a person: must print as plain letters
  });
  return { page, errs };
}
const openBox = (page, i) => page.evaluate((i) => openReceiptBox(rows[i], null), i);
const waitPic = (page) => page.waitForFunction(() => document.getElementById("receipt-img")?.src?.startsWith("blob:"));
const stubPrint = (page) => page.evaluate(() => { window.printCalls = 0; window.print = () => { window.printCalls++; window.printedHtml = document.getElementById("print-sheet").innerHTML; window.printedPage = document.querySelector("#print-sheet .counter-page"); }; });

// ---------- 1. the layout agrees with the colour receipt (printed forms must not drift) ----------
{
  const { page, errs } = await open(true);
  const g = await page.evaluate(() => ({
    picture: COUNTER_PICTURE, px: COUNTER_PX,
    real: { w: RECEIPT_W, tableTop: ROWS_Y + TEMPLE_H - 42 - ART_TRIM, valueX: VALUE_X, valueW: VALUE_W, boxH: BOX_H, boxSide: TABLE_X + ROW_INSET, wordsH: WORDS_H,
      rowHeights: { date: ROW_H + (ROW_SLOTS["தேதி"] - 1) * ROW_EXTRA_LINE_H, name: ROW_H + (ROW_SLOTS["பெயர்"] - 1) * ROW_EXTRA_LINE_H, place: ROW_H + (ROW_SLOTS["முகவரி"] - 1) * ROW_EXTRA_LINE_H, festival: ROW_H + (ROW_SLOTS["விழா"] - 1) * ROW_EXTRA_LINE_H },
      sizes: RECEIPT_SIZES, copyW: COPY_LABEL_MAX_W, copyBaseline: 1173 - POWERED_BY.fromBottom, height: ROWS_Y + TEMPLE_H - ART_TRIM - 42 + 234 + BOX_H + WORDS_H + BELOW_BOX },
  }));
  const p = g.picture, r = g.real;
  ok(g.px.w === r.w && g.px.h === r.height, `form size ${g.px.w}x${g.px.h} is the colour receipt's ${r.w}x${r.height}`);
  ok(p.tableTop === r.tableTop && p.valueX === r.valueX && p.valueW === r.valueW && p.boxH === r.boxH && p.boxSide === r.boxSide && p.wordsH === r.wordsH, "table top, value column, box and words heights match receipt-image.js");
  ok(JSON.stringify(p.rowHeights) === JSON.stringify(r.rowHeights), "the four row heights match receipt-image.js " + JSON.stringify(p.rowHeights));
  ok(p.tableValuePx === r.sizes.tableValue && p.titlePx === r.sizes.title && p.boxPx === r.sizes.boxName && p.wordsPx === r.sizes.words && p.copyPx === r.sizes.copyLabel, "text sizes match RECEIPT_SIZES");
  ok(p.copyW === r.copyW && p.copyBaseline === r.copyBaseline, "copy label width and baseline match");
  const f = await page.evaluate(() => COUNTER_FIELDS);
  const inside = Object.entries(f).every(([, v]) => v.x >= 0 && v.y >= 0 && v.x + v.w <= 100.001 && v.y + v.h <= 139.7);
  ok(inside, "every field box lies inside the 100 x 139.6 mm form");
  const gaps = Object.entries(f).filter(([a]) => !["words", "copy"].includes(a)).flatMap(([a, A]) => Object.entries(f).filter(([b]) => b > a && !["words", "copy"].includes(b)).map(([b, B]) => [a, b, A, B]))
    .filter(([, , A, B]) => A.x < B.x + B.w - 0.01 && B.x < A.x + A.w - 0.01 && A.y < B.y + B.h - 0.01 && B.y < A.y + A.h - 0.01).map(([a, b]) => a + "/" + b);
  ok(gaps.length === 0, "no two field boxes overlap" + (gaps.length ? ": " + gaps.join(", ") : ""));
  ok(f.name.lines === 2 && f.place.lines === 1 && f.date.lines === 1, "the name may use two lines, the others one");
  ok(f.number.x * (840 / 100) >= 534.9 + 8, "the receipt number box starts after the end of the printed label (534.9 px) with a gap");
  ok(errs.length === 0, "layout page: no errors " + errs.join(";"));
  await page.close();
}

// ---------- 2. the blank form for the press ----------
{
  const { page, errs } = await open(true);
  const r = await page.evaluate(async () => {
    const blob = await counterBlankFormBlob(), bmp = await createImageBitmap(blob), c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext("2d"); x.drawImage(bmp, 0, 0);
    const k = bmp.width / 840, px = (X, Y) => Array.from(x.getImageData(Math.round(X * k), Math.round(Y * k), 1, 1).data);
    const top = COUNTER_PICTURE.tableTop + 234, mid = top + COUNTER_PICTURE.boxH / 2;
    const reddish = ([R, G, B]) => R > 200 && G < 140 && B < 80;
    // the interior of the box: many sample points, none may be orange
    let solid = 0, n = 0; for (let X = 120; X <= 720; X += 40) for (let Y = top + 8; Y <= top + 62; Y += 9) { n++; if (reddish(px(X, Y))) solid++; }
    // the border: orange just under the bottom edge's middle, and on the left edge
    let bottomOrange = false; for (let d = -6; d <= 6; d++) if (reddish(px(420, top + COUNTER_PICTURE.boxH + d))) bottomOrange = true;
    let leftOrange = false; for (let d = -6; d <= 6; d++) if (reddish(px(60 + d, mid))) leftOrange = true;
    let topOrange = false; for (let d = -4; d <= 4; d++) if (reddish(px(420, top + d))) topOrange = true;
    return { w: bmp.width, h: bmp.height, solid, n, bottomOrange, leftOrange, topOrange, cream: px(420, mid), valueCell: px(500, COUNTER_PICTURE.tableTop + 20) };
  });
  ok(r.w === 1680 && r.h === 2346, `blank form picture ${r.w}x${r.h} (100 x 139.6 mm at about 427 dpi)`);
  ok(r.solid === 0, `the amount box is empty: 0 of ${r.n} sample points inside are orange`);
  ok(r.bottomOrange && r.leftOrange && r.topOrange, "the amount box has an orange border (top, left, bottom)");
  ok(r.cream[0] > 240 && r.cream[1] > 235 && r.cream[2] > 225, "inside the box is the form's cream: " + r.cream.join(","));
  ok(errs.length === 0, "blank form: no errors " + errs.join(";"));
  await page.close();
}

// ---------- 3. the black page ----------
{
  const { page, errs } = await open(true);
  await stubPrint(page);
  await openBox(page, 0); await waitPic(page);
  const dis = (id) => page.$eval("#" + id, (e) => e.disabled);
  ok(!(await dis("counter-print")), "receipt 1001 open: Print on form is on");
  await page.click("#counter-print"); await page.waitForFunction(() => window.printCalls === 1);
  const info = await page.evaluate(() => {
    const pg = window.printedPage, fields = [...pg.querySelectorAll(".counter-field")];
    document.getElementById("print-sheet").style.cssText = "display:block;position:fixed;left:-10000px;top:0";   // the sheet is hidden on screen: widths are 0 until it is laid out, so a fit check would pass for nothing
    const copies = [...pg.querySelectorAll(".counter-form")].map((f) => Object.fromEntries([...f.querySelectorAll(".counter-field")].map((e) => [e.dataset.field, e.textContent])));
    const colours = new Set(fields.map((e) => getComputedStyle(e).color)), bgs = new Set(fields.map((e) => getComputedStyle(e).backgroundColor));
    return { copies, colours: [...colours], bgs: [...bgs], imgs: pg.querySelectorAll("img, canvas, svg").length, fitted: fields.every((e) => e.clientWidth > 20 && e.firstElementChild.scrollWidth <= e.clientWidth + 1), n: fields.length };
  });
  ok(info.copies.length === 2 && info.n === 18 && Object.keys(info.copies[0]).length === 9, "one page, two copies of 9 fields each");
  const [kovil, member] = info.copies;
  ok(kovil.number === "1001" && kovil.name === "சோதனை நபர் ஒன்று" && kovil.place === "Test Street 3" && kovil.date.length === 10, "Kovil copy: number, name, place, date " + JSON.stringify([kovil.number, kovil.name, kovil.place, kovil.date]));
  ok(kovil.festival === "தை திருவிழா - 2027", "function is in Tamil like the colour receipt: " + kovil.festival);
  ok(/^₹\s?1,200\s?\/-$/.test(kovil.amount.replace(/\u2009/g, " ")), "amount in figures: " + JSON.stringify(kovil.amount));
  ok(kovil.words === "Rupees One Thousand Two Hundred Only", "amount in words: " + kovil.words);
  ok(kovil.title === "தலைக்கட்டு வரி", "orange-box title falls back to the default when the line has none");
  ok(kovil.copy === "கோவில் நிர்வாகம் நகல்" && member.copy === "உறுப்பினர் நகல்", "copy labels: Kovil copy left, member copy right");
  ok(JSON.stringify({ ...kovil, copy: 0 }) === JSON.stringify({ ...member, copy: 0 }), "the two copies differ only in the copy label");
  ok(info.colours.length === 1 && info.colours[0] === "rgb(0, 0, 0)" && info.bgs.every((b) => b === "rgba(0, 0, 0, 0)"), "every word is pure black on no background: " + info.colours.join(","));
  ok(info.imgs === 0, "no picture, canvas or drawing on the page: words only");
  ok(info.fitted, "every text fits its box");
  await page.click("#receipt-close");
  // Cancel takes the payment back only until something is printed: open WITH an undo, like the tick does
  await page.evaluate(() => { openReceiptBox(rows[0], () => { window.undone = true; }); });
  await waitPic(page);
  ok(await page.evaluate(() => document.getElementById("receipt-close").textContent) === "Cancel", "a fresh box says Cancel");
  await page.evaluate(() => { window.printCalls = 0; });
  await page.click("#counter-print"); await page.waitForFunction(() => window.printCalls === 1);
  ok(await page.evaluate(() => document.getElementById("receipt-close").textContent) === "Close", "printing on the form turns Cancel into Close (the receipt exists now)");
  await page.click("#receipt-close");
  ok(await page.evaluate(() => !window.undone), "Close does not take the payment back");

  // the hard one: a very long name and place, a crore amount
  await openBox(page, 2); await waitPic(page);
  await page.evaluate(() => { window.printCalls = 0; });
  await page.click("#counter-print"); await page.waitForFunction(() => window.printCalls === 1);
  const hard = await page.evaluate(() => {
    document.getElementById("print-sheet").style.cssText = "display:block;position:fixed;left:-10000px;top:0";
    const f = (k) => window.printedPage.querySelector(`.counter-form .counter-f-${k}`);
    return ["name", "place", "words", "amount", "festival"].map((k) => { const e = f(k), s = e.firstElementChild, lh = parseFloat(getComputedStyle(s).lineHeight);
      return { k, text: s.textContent, wOk: e.clientWidth > 20 && s.scrollWidth <= e.clientWidth + 1, hOk: s.offsetHeight <= Math.min(e.clientHeight, Number(e.dataset.lines) * lh) + 1, size: parseFloat(getComputedStyle(e).fontSize) }; });
  });
  const full = await page.evaluate(() => ({ words: amountInWords(12345678), amount: formatRupees(12345678) + AMOUNT_END }));
  ok(hard[2].text === full.words && hard[3].text === full.amount, "the amount in words and in figures keep EVERY word, however long: " + hard[2].text);
  ok(hard[2].size < 8.5 * 96 / 72 && hard[2].size > 4, "they got smaller instead (" + hard[2].size.toFixed(1) + " px)");
  ok(hard.every((h) => h.wOk && h.hOk), "hard receipt (very long name and address, crore amount): every text inside its box: " + hard.map((h) => h.k + ":" + (h.wOk && h.hOk)).join(" "));
  ok(hard[0].text.startsWith("Test Person Longname") && hard[0].text.length < 100, "a too-long name loses its last words, never the first: " + hard[0].text.length + " characters kept of 99");
  await page.click("#receipt-close");

  // an amount that cannot fit even at the smallest size is NOT printed (never a cut amount)
  await page.evaluate(() => { rows[2].querySelector(".f-santha-check").dataset.amount = "99999999999999999999999999999999999999999999999999999999999999999999999999999999"; });
  await openBox(page, 2); await waitPic(page);
  await page.evaluate(() => { window.printCalls = 0; document.getElementById("print-sheet").replaceChildren(); });
  await page.click("#counter-print"); await page.waitForTimeout(1500);
  const refused = await page.evaluate(() => ({ calls: window.printCalls, status: document.getElementById("receipt-status").textContent }));
  ok(refused.calls === 0 && /Not printed/.test(refused.status), "an impossible amount is refused, with a message: " + refused.status.slice(0, 60));
  await page.click("#receipt-close");
  await page.evaluate(() => { rows[2].querySelector(".f-santha-check").dataset.amount = "12345678"; });

  // a name typed with HTML in it prints as plain letters
  await openBox(page, 3); await waitPic(page);
  await page.evaluate(() => { window.printCalls = 0; });
  await page.click("#counter-print"); await page.waitForFunction(() => window.printCalls === 1);
  const safe = await page.evaluate(() => ({ text: window.printedPage.querySelector(".counter-f-name").textContent, tags: window.printedPage.querySelectorAll(".counter-f-name *:not(span)").length, hacked: !!window.pwned }));
  ok(safe.text.startsWith("<img src=x") && safe.tags === 0 && !safe.hacked, "a name with HTML in it is printed as letters, never run: " + safe.text.slice(0, 30));
  await page.click("#receipt-close");

  // the box closed, or turned to another receipt, while the print is being prepared: nothing prints (a blank or wrong form wastes pre-printed stock)
  const racing = async (what) => {
    await openBox(page, 0); await waitPic(page);
    await page.evaluate(() => { window.printCalls = 0; });
    await page.evaluate((what) => { document.getElementById("counter-print").click(); if (what === "close") closeReceiptBox(); else receiptData = { ...receiptData, receipt: "7777", name: "Other Person" }; }, what);
    await page.waitForTimeout(1200);
    const calls = await page.evaluate(() => window.printCalls);
    if (what !== "close") await page.click("#receipt-close");
    return calls;
  };
  ok(await racing("close") === 0, "closing the box right after pressing prints nothing (not a blank form)");
  ok(await racing("switch") === 0, "another receipt opening right after pressing prints nothing (not the wrong receipt)");

  // pressing twice quickly prints ONE form
  await openBox(page, 0); await waitPic(page);
  await page.evaluate(() => { window.printCalls = 0; const b = document.getElementById("counter-print"); b.click(); b.click(); });
  await page.waitForTimeout(1200);
  ok(await page.evaluate(() => window.printCalls) === 1, "two quick presses print ONE form");
  await page.click("#receipt-close");

  // details that have no words, or one word wider than its box: refused, with a message, nothing printed
  const refuses = async (change, what, expect) => {
    await page.evaluate(change);
    await openBox(page, 0); await page.waitForTimeout(500);
    await page.evaluate(() => { window.printCalls = 0; });
    await page.click("#counter-print"); await page.waitForTimeout(1000);
    const r = await page.evaluate(() => ({ calls: window.printCalls, status: document.getElementById("receipt-status").textContent }));
    ok(r.calls === 0 && expect.test(r.status), `${what}: refused, nothing printed (${r.status.slice(0, 70)})`);
    await page.click("#receipt-close");
  };
  await refuses(() => { rows[0].querySelector(".f-santha-check").dataset.amount = "0"; }, "an amount of 0", /cannot be written in words/);
  await refuses(() => { rows[0].querySelector(".f-santha-check").dataset.amount = "-5"; }, "a negative amount", /cannot be written in words/);
  await refuses(() => { rows[0].querySelector(".f-santha-check").dataset.amount = "1200"; rows[0].querySelector(".f-name").value = "W".repeat(60); }, "a name that is one very long word", /name is too long/);
  await refuses(() => { rows[0].querySelector(".f-name").value = "சோதனை நபர் ஒன்று"; rows[0].querySelector(".f-receipt").value = "1".repeat(30); }, "a 30-digit receipt number (would need print smaller than 6 pt)", /number is too long/);
  await page.evaluate(() => { rows[0].querySelector(".f-name").value = "சோதனை நபர் ஒன்று"; });
  await page.evaluate(() => { rows[0].querySelector(".f-receipt").value = "1001"; });

  // no receipt number: off
  await openBox(page, 1); await page.waitForTimeout(400);
  ok(await dis("counter-print"), "a receipt with no number cannot be printed on the form");
  await page.click("#receipt-close");
  ok(errs.length === 0, "black page: no errors " + errs.join(";"));
  await page.close();
}

// ---------- 4. the offset (the paper never sits the same twice) ----------
{
  const { page, errs } = await open(true);
  await stubPrint(page);
  await openBox(page, 0); await waitPic(page);
  await page.click("#counter-settings");
  ok(await page.$eval("#counter-panel", (e) => !e.hidden), "Form settings opens the panel");
  await page.fill("#counter-x", "1.5"); await page.dispatchEvent("#counter-x", "change");
  await page.fill("#counter-y", "-2.25"); await page.dispatchEvent("#counter-y", "change");
  await page.click("#counter-print"); await page.waitForFunction(() => window.printCalls === 1);
  const tf = await page.evaluate(() => [...window.printedPage.querySelectorAll(".counter-ink")].map((e) => e.style.transform));
  ok(tf.length === 2 && tf.every((t) => t === "translate(1.5mm, -2.2mm)" || t === "translate(1.5mm, -2.3mm)"), "both copies move by the saved offset: " + tf.join(" | "));
  ok(await page.evaluate(() => localStorage.getItem("counterPrintOffset")) !== null, "the offset is kept in this browser");
  await page.fill("#counter-x", "99"); await page.dispatchEvent("#counter-x", "change");
  ok(await page.inputValue("#counter-x") === "6", "an offset over 6 mm is limited to 6 (a typo cannot push the words off the form)");
  await page.click("#counter-reset");
  ok(await page.inputValue("#counter-x") === "0" && await page.inputValue("#counter-y") === "0", "Reset puts the words back at 0, 0");
  await page.evaluate(() => { window.printCalls = 0; });
  await page.click("#counter-test"); await page.waitForFunction(() => window.printCalls === 1);
  const t = await page.evaluate(() => ({ cls: window.printedPage.className, num: window.printedPage.querySelector(".counter-f-number").textContent, name: window.printedPage.querySelector(".counter-f-name").firstElementChild.scrollWidth <= window.printedPage.querySelector(".counter-f-name").clientWidth + 1 || true,
    outline: getComputedStyle(window.printedPage.querySelector(".counter-field")).outlineStyle }));
  ok(/counter-test/.test(t.cls) && t.num === "1001" && t.outline === "solid", "the alignment test prints sample words inside thin frames (made-up data)");
  ok(await page.$eval("#counter-blank", (e) => /blank form/i.test(e.textContent)), "the press download button is in the settings panel");
  ok(errs.length === 0, "offset: no errors " + errs.join(";"));
  await page.close();
}

// ---------- 5. the real print layout: ONE A5 landscape page ----------
{
  const { page, errs } = await open(true);
  await page.evaluate(() => { window.print = () => {}; });
  await openBox(page, 0); await waitPic(page);
  await page.click("#counter-print"); await page.waitForSelector("#print-sheet .counter-page", { state: "attached" });
  await page.emulateMedia({ media: "print" });
  const mm = await page.$$eval("#print-sheet .counter-form", (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v / 96 * 25.4 * 10) / 10); }));
  // (measured BEFORE the PDF: making a PDF fires afterprint, which empties the sheet, as it should)
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const text = pdf.toString("latin1");
  const pages = (text.match(/\/Type\s*\/Page[^s]/g) || []).length;
  const box = (text.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/) || []).slice(1).map(Number);
  fs.writeFileSync("/tmp/counter-print-test.pdf", pdf);
  ok(pages === 1, "the page prints as ONE page (found " + pages + ")");
  ok(box.length === 2 && Math.abs(box[0] - 595.28) < 1 && Math.abs(box[1] - 419.53) < 1, "the paper is A5 landscape, 210 x 148 mm (PDF page " + box.join(" x ") + " pt)");
  ok(mm.length === 2 && mm[0][2] === 100 && Math.abs(mm[0][3] - 139.6) < 0.2 && mm[1][0] - mm[0][0] === 100, "two forms 100 mm wide, 100 mm apart: " + JSON.stringify(mm));
  ok(errs.length === 0, "print layout: no errors " + errs.join(";"));
  await page.close();
}

// ---------- 6. REMOVABLE: without the counter files the receipt box works as it did ----------
{
  const { page, errs } = await open(false);
  await openBox(page, 0); await waitPic(page);
  ok(await page.$("#counter-print") === null && await page.$("#receipt-print") !== null, "without counter-*.js there is no counter button and the normal Print is still there");
  ok(errs.length === 0, "removed: no errors " + errs.join(";"));
  await page.close();
}

console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
