// "All receipts" (WhatsApp, a person with several receipts) must not send or file a stack that holds a number another line already has (owner, 28 Dec).
// The box checks only the receipt in view; this checks the OTHERS in the stack before "All" is offered. Real receipt-all.js, receipt-pick.js and
// receipt-duplicate.js on a static page with a FAKE database. The arrows are a stub (receiptCarousel.all). Needs the local server on port 8099.
//   node tests/receipt-all-duplicate.mjs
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
const choices = () => page.$$eval("#receipt-pick .receipt-pick-num", (b) => b.map((x) => x.textContent));
const warnings = () => page.$$eval("#receipt-pick .receipt-status", (p) => p.map((x) => x.textContent));
const ask = async (stackIdx, viewIdx) => {
  await page.evaluate(([stack, view]) => {
    document.getElementById("receipt-pick")?.remove();
    window.receiptCarousel = undefined;
    openReceiptBox(rows[view], null);
    window.receiptCarousel = { all: () => ({ items: stack.map((i) => ({ tr: rows[i] })), index: stack.indexOf(view) }) };
    askWhichReceipts(document.body, () => {});
  }, [stackIdx, viewIdx]);
  await page.waitForSelector("#receipt-pick", { timeout: 3000 });
};
// rows: 0 = A (5001, free), 1 = B (1001, held by Test Donor One), 2 = own line 3001 (free), 3 = D (no number)

await ask([0, 2], 0);
ok(JSON.stringify(await choices()) === JSON.stringify(["This receipt only", "All 2 receipts (one picture)"]) && !(await warnings()).length, "all numbers free: both choices, no warning");

await ask([0, 1], 0);
ok((await choices()).length === 1 && (await choices())[0] === "This receipt only", "another receipt in the stack has a taken number (B: 1001): only \"This receipt only\" is offered");
ok((await warnings()).some((w) => /Number 1001 \(Test Person B\) is already on Test Donor One/.test(w)), "the warning names the number, the receipt and who has it");

await ask([0, 1], 1);
ok((await choices()).length === 2, "the taken number is the one in view: the box's own check handles it, \"All\" is not held here (the stack's other receipts are clean)");

await ask([0, 3], 0);
ok((await choices()).length === 2, "a receipt with no number is not a clash");

await page.evaluate(() => { window.broken = true; });
await ask([0, 1], 0);
ok((await choices()).length === 2, "the database check fails (offline): no false blocking");
await page.evaluate(() => { window.broken = false; });

ok(errs.length === 0, "no page errors " + errs.join(";"));
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
