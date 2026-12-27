// Page 11 (the last expenses page): the closing note and the two folded-hands pictures must never overlap each other, nor the frame, whatever the table's length.
// The REAL invitation-pages.js + invitation.css (+ invitation-festive.css for Rich Festive) drawn in a real browser, print media, with made-up expense lines.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).
// Bug found 27 Dec (owner's screenshot): with a long table the note ran down into the pictures, and in Rich Festive the pictures touched the gold corner scrolls.
import { chromium } from "playwright-core";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const FACES = [500, 600, 700, 800].map((w) => `@font-face { font-family: "Noto Sans Tamil"; font-weight: ${w}; src: url(fonts/NotoSansTamil-${w}.ttf); }`).join("\n");
const fixture = (cls) => `<!doctype html><meta charset=utf-8><link rel=stylesheet href="style.css"><link rel=stylesheet href="invitation.css"><link rel=stylesheet href="invitation-festive.css"><style>${FACES}
@media screen { #inv-share { display: block !important; } #inv-share .inv-page { display: block; position: relative; overflow: hidden; width: 9in; height: 12in; margin: 0; } }</style>
<body class="${cls}"><div id="inv-share"></div><script>var SUPABASE_URL="x",SUPABASE_ANON_KEY="y";window.supabase={createClient:()=>({auth:{}})};</script><script src="../money-format.js"></script><script src="core.js"></script><script src="invitation-text.js"></script><script src="invitation-pages.js"></script>`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });

// Draws the last expenses page for `n` lines the way buildInvitation does (invFlow, then invClosing on the last page); returns the boxes in inches from the page's corner.
const sweep = (page, counts, photos) => page.evaluate(async ({ counts, photos }) => {
  const out = [];
  for (const n of counts) {
    window.invExpenseRows = () => Array.from({ length: n }, (_, i) => ["Test expense item " + (i + 1), 1000 + i]);
    const f = { id: 1, year: 2026, name: "x" }, pages = invFlow([invExpenseSection(f)]), last = pages[pages.length - 1];
    document.getElementById("inv-share").innerHTML = invPage(11, `${invBlock(last.frags[0])}${invClosing(f)}`);
    if (photos) for (const img of document.querySelectorAll("img[data-photo]")) { img.src = img.dataset.photo; img.classList.add("inv-namaste-photo"); }
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    const g = (s) => document.querySelector(s).getBoundingClientRect(), pg = g(".inv-page"), fr = g(".inv-frame"), bw = parseFloat(getComputedStyle(document.querySelector(".inv-frame")).borderBottomWidth);
    const r = (b) => ({ l: (b.left - pg.left) / 96, t: (b.top - pg.top) / 96, r: (b.right - pg.left) / 96, b: (b.bottom - pg.top) / 96 });
    out.push({ n, pages: pages.length, table: r(g(".inv-expenses")), note: r(g(".inv-note p")), left: r(g(".inv-namaste")), right: r(g(".inv-namaste-r")), frameInnerBottom: (fr.bottom - bw - pg.top) / 96, body: r(g(".inv-body")) });
  }
  return out;
}, { counts, photos });

const counts = Array.from({ length: 70 }, (_, i) => 1 + i);
for (const [label, cls, photos, minX] of [["Rich Festive", "inv-printing inv-sharing inv-festive inv-trend", true, 1.3], ["Color", "inv-printing inv-sharing inv-festive", true, 0.9], ["Normal WhatsApp / booklet", "inv-printing inv-sharing", false, 0.8]]) {
  const page = await browser.newPage({ viewport: { width: 864, height: 1152 } });
  await page.route("**/functions-dashboard/_hands.html", (r) => r.fulfill({ contentType: "text/html", body: fixture(cls) }));
  await page.goto("http://localhost:8099/functions-dashboard/_hands.html"); await page.emulateMedia({ media: "print" }); await page.evaluate(() => document.fonts.ready);
  const rows = await sweep(page, counts, photos); await page.close();
  const bad = (pred) => rows.filter(pred).map((x) => x.n).join(",");
  ok(!bad((x) => Math.max(x.left.t, x.right.t) < x.note.b + 0.05), `${label}: the pictures never touch the note's text (all ${rows.length} table lengths; closest gap ${Math.min(...rows.map((x) => Math.min(x.left.t, x.right.t) - x.note.b)).toFixed(2)}in)`);
  ok(!bad((x) => x.note.t < x.table.b), `${label}: the note starts under the table (never over it)`);
  ok(!bad((x) => Math.max(x.left.b, x.right.b) > x.body.b + 0.14), `${label}: the pictures stay inside the page body (rows ${bad((x) => Math.max(x.left.b, x.right.b) > x.body.b + 0.14) || "none wrong"})`);
  ok(!bad((x) => Math.max(x.left.b, x.right.b) > x.frameInnerBottom - 0.05), `${label}: the pictures stay above the frame's lower line (closest ${Math.min(...rows.map((x) => x.frameInnerBottom - Math.max(x.left.b, x.right.b))).toFixed(2)}in; the printed design leaves 0.07in)`);
  ok(!bad((x) => x.left.l < minX - 0.01 || x.right.r > 9 - minX + 0.01), `${label}: the pictures keep ${minX}in away from the page edges${label === "Rich Festive" ? " (the gold corner scrolls)" : ""}`);
  ok(!bad((x) => Math.min(x.left.b - x.left.t, x.right.b - x.right.t) < (photos ? 1.0 : 1.0) - 0.01), `${label}: the pictures are never smaller than 1in tall`);
  ok(!bad((x) => x.note.b > x.body.b), `${label}: the note itself stays inside the page body (it used to run past it with a full table)`);
  ok(new Set(rows.map((x) => x.pages)).size > 1 && rows.at(-1).pages > rows[0].pages, `${label}: a long table moves on to another page instead of crowding the closing (pages: ${[...new Set(rows.map((x) => x.pages))].join(", ")})`);
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
