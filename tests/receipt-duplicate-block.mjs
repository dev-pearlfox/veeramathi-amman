// A receipt number already used in the same function BLOCKS the receipt box (HEART_LOGIC 13f, owner decision 28 Dec): WhatsApp, Print, Save and close
// and Add to A4 sheet stay off until the number is changed. Real receipt.js, receipt-duplicate.js and receipt-sheet.js on a static page with a FAKE
// database (no real login, nothing real is read or written). Needs the local server on port 8099.
import { launchChromium } from "./noticeboard-fake-data.mjs";

const browser = await launchChromium();
const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const S = (f, v) => `<script src="${f}${v ? "?v=" + v : ""}" defer></script>`;
await page.route("**/function-expenses/static-box.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8>
<link rel=stylesheet href="style.css"><link rel=stylesheet href="receipt.css"><link rel=stylesheet href="receipt-carousel.css"><link rel=stylesheet href="receipt-sheet.css">
<div id=print-sheet></div><div id=rows></div>
<script>
var functionsList=[{id:1,name:"Thai Thiruvizha",year:2027}], selectedFunctionId=1; var memberForName=()=>null; var incomeReceiptDetails=(tr)=>({name:"Own Line", place:"", mobile:"9000000001", amount:500, title:"donation", receipt:tr.querySelector('.f-income[data-field="receipt"]').value.trim()}); var paidDateText=()=>""; var incomePersonOf=()=>null;
var people=[{id:"p-head", name:"Test Head Person"}]; var displayName=(p)=>p.name||"";
// the fake database: tables as plain lists; a number can be slow (\`slow\`) or make the whole check fail (\`broken\`)
window.db={ ledger_entries:[{person_id:"p-head", function_id:1, receipt_no:"2002"}],
  income_entries:[{id:"x1", name:"Test Donor One", name_en:"", function_id:1, receipt_no:"1001"}, {id:"own", name:"Own Line", name_en:"", function_id:1, receipt_no:"3001"}] };
window.slow={}; window.broken=false; window.asked=[];
var client={ from:(table)=>{ const f={}; const q={ select:()=>q, eq:(c,v)=>{ f[c]=v; return q; },
  then:(ok,bad)=>new Promise((res)=>setTimeout(()=>res(window.broken?{data:null,error:{message:"offline"}}:{data:window.db[table].filter((r)=>Object.entries(f).every(([c,v])=>r[c]===v)),error:null}), window.slow[f.receipt_no]||5)).then(ok,bad) }; window.asked.push(table); return q; } };
</script>
${S("../function-rules.js")}${S("../money-format.js")}${S("amount-words.js")}${S("receipt-image.js", "20270101v")}${S("receipt-folder.js")}${S("receipt-pick.js")}${S("receipt-all.js")}${S("receipt.js")}${S("receipt-sheet.js")}${S("receipt-duplicate.js")}` }));
await page.goto("http://localhost:8099/function-expenses/static-box.html", { waitUntil: "load" });
await page.evaluate(() => {
  window.mk = (name, no, id) => { const tr = document.createElement("tr"); if (id) tr.dataset.id = id;
    tr.innerHTML = id   // a donation line (it has an id) keeps its number in an income box; a head-tax row in a head-tax box
      ? `<input class="f-name" value="${name}"><input class="f-income" data-field="receipt" value="${no}">`
      : `<input class="f-name" value="${name}"><input class="f-place" value="Test Street 3"><input class="f-mobile" value="9000000001"><input class="f-receipt" value="${no}"><input type="checkbox" class="f-santha-check" data-amount="500">`;
    document.getElementById("rows").appendChild(tr); return tr; };
  window.rows = [mk("Test Person A", "5001"), mk("Test Person B", "1001"), mk("Own Line", "3001", "own"), mk("Test Person D", "")];
});

let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const off = (id) => page.$eval("#" + id, (e) => e.disabled);
const four = async () => [await off("receipt-wa"), await off("receipt-print"), await off("receipt-save-close"), await off("sheet-add")];
const allOff = async () => (await four()).every(Boolean), allOn = async () => (await four()).every((x) => !x);
const note = () => page.$eval("#receipt-dup", (e) => e.textContent);
const open = (i) => page.evaluate((i) => openReceiptBox(rows[i], null), i);
const typeNo = async (v) => { await page.fill("#receipt-no", ""); await page.fill("#receipt-no", v); };
const settle = () => page.waitForTimeout(900);

await open(0); await settle();
ok(await allOn() && (await note()) === "", "a free number (5001): all four buttons on, no warning");

await typeNo("1001");
ok(await allOff(), "right after typing 1001 the buttons are already off (held until the check answers)");
await settle();
ok(await allOff() && /1001 is already on Test Donor One/.test(await note()) && /Change the number/.test(await note()), "1001 is on another donor line: buttons stay off, the warning names who and says to change it");
ok(await page.evaluate(() => document.activeElement.id === "receipt-no"), "the cursor is in the number box so it can be fixed");

await typeNo("2002"); await settle();
ok(await allOff() && /2002 is already on Test Head Person/.test(await note()), "a head-tax number of another member (ledger_entries) blocks too, with the member's name");

await typeNo("1003"); await settle();
ok(await allOn() && (await note()) === "", "changing it to a free number (1003) switches everything back on and clears the warning");

await typeNo(""); await settle();
ok(await allOff() && /Type the/.test(await page.$eval("#receipt-status", (e) => e.textContent)), "an empty number is still blocked (the older rule)");

// the line's own number is not a clash
await open(2); await settle();
ok(await allOn() && (await note()) === "", "a line's OWN number (3001 on its own line) is not a clash");

// a late answer must not win: 1001 answers slowly, 1004 quickly
await open(0); await settle();
await page.evaluate(() => { window.slow = { "1001": 1200 }; });
await typeNo("1001"); await page.waitForTimeout(500);
await typeNo("1004"); await page.waitForTimeout(2200);
ok(await allOn() && (await note()) === "", "a slow answer for an old number (1001) does not block the newer free number (1004)");
await page.evaluate(() => { window.slow = {}; });

// the box opened on a clash, then on another receipt: nothing stays blocked
await open(1); await settle();
ok(await allOff() && /1001 is already on Test Donor One/.test(await note()), "opening a receipt whose number is already taken (B: 1001, no own line id) blocks it straight away, no typing needed");
await open(0); await settle();
ok(await allOn() && (await note()) === "", "opening a clean receipt after a blocked one: all four buttons on again");

// the check fails (offline): the box must stay usable
await page.evaluate(() => { window.broken = true; });
await typeNo("1001"); await settle();
ok(await allOn() && (await note()) === "", "the database check fails: no false blocking, the box still works");
await page.evaluate(() => { window.broken = false; });

ok(errs.length === 0, "no page errors " + errs.join(";"));
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
