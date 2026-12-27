// Page 11 (the last expenses page): the closing note and the two folded-hands pictures must never overlap each other, nor the frame, whatever the table's length.
// The REAL invitation-pages.js + invitation.css (+ invitation-festive.css for Rich Festive) drawn in a real browser, print media, with made-up expense lines.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).
// Bug found 27 Dec (owner's screenshot): with a long table the note ran down into the pictures, and in Rich Festive the pictures touched the gold corner scrolls.
// Owner's rule: the page flow must NOT change (no row, no text moves to another sheet); only the pictures give way, by getting smaller in the empty area.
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
    // does any DRAWN pixel (alpha > 40) of a picture fall inside a note line's rectangle plus 0.03in? (the pictures have transparent corners, so their rectangles are not the figure)
    const pad = 0.03 * 96, touches = (sel, rg) => { const im = document.querySelector(sel), b = im.getBoundingClientRect(); if (!im.naturalWidth || b.width < 2) return false; const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const cx = c.getContext("2d"); cx.drawImage(im, 0, 0); const sx = c.width / b.width, sy = c.height / b.height; for (const ln of rg) { const x0 = Math.max(b.left, ln.left - pad), x1 = Math.min(b.right, ln.right + pad), y0 = Math.max(b.top, ln.top - pad), y1 = Math.min(b.bottom, ln.bottom + pad); if (x1 <= x0 || y1 <= y0) continue; const d = cx.getImageData(Math.floor((x0 - b.left) * sx), Math.floor((y0 - b.top) * sy), Math.max(1, Math.ceil((x1 - x0) * sx)), Math.max(1, Math.ceil((y1 - y0) * sy))).data; for (let k = 3; k < d.length; k += 4) if (d[k] > 40) return true; } return false; };
    const lineRects = (() => { const rg = document.createRange(); rg.selectNodeContents(document.querySelector(".inv-note p")); const L = []; for (const c of rg.getClientRects()) { if (c.width < 2) continue; const q = L.find((m) => Math.abs(m.top - c.top) < 6); if (q) { q.left = Math.min(q.left, c.left); q.right = Math.max(q.right, c.right); q.bottom = Math.max(q.bottom, c.bottom); } else L.push({ left: c.left, right: c.right, top: c.top, bottom: c.bottom }); } return L; })();
    const r = (b) => ({ l: (b.left - pg.left) / 96, t: (b.top - pg.top) / 96, r: (b.right - pg.left) / 96, b: (b.bottom - pg.top) / 96 });
    out.push({ n, pages: pages.length, shape: pages.map((p) => p.frags[0].end - p.frags[0].start).join("+"), table: r(g(".inv-expenses")), note: r(g(".inv-note p")), lines: (() => { const rg = document.createRange(); rg.selectNodeContents(document.querySelector(".inv-note p")); const L = []; for (const c of rg.getClientRects()) { if (c.width < 2) continue; const q = L.find((m) => Math.abs(m.top - c.top) < 6); if (q) { q.left = Math.min(q.left, c.left); q.right = Math.max(q.right, c.right); q.bottom = Math.max(q.bottom, c.bottom); } else L.push({ left: c.left, right: c.right, top: c.top, bottom: c.bottom }); } return L.sort((m, n) => m.top - n.top).map(r); })(), left: r(g(".inv-namaste")), right: r(g(".inv-namaste-r")), touchL: touches(".inv-namaste", lineRects), touchR: touches(".inv-namaste-r", lineRects), frameInnerBottom: (fr.bottom - bw - pg.top) / 96, body: r(g(".inv-body")) });
  }
  return out;
}, { counts, photos });

const counts = Array.from({ length: 70 }, (_, i) => 1 + i);
for (const [label, cls, photos, minX] of [["Rich Festive", "inv-printing inv-sharing inv-festive inv-trend", true, 0.68], ["Color", "inv-printing inv-sharing inv-festive", true, 0.69], ["Normal WhatsApp / booklet", "inv-printing inv-sharing", false, 0.8]]) {
  const page = await browser.newPage({ viewport: { width: 864, height: 1152 } });
  await page.route("**/functions-dashboard/_hands.html", (r) => r.fulfill({ contentType: "text/html", body: fixture(cls) }));
  await page.goto("http://localhost:8099/functions-dashboard/_hands.html"); await page.emulateMedia({ media: "print" }); await page.evaluate(() => document.fonts.ready);
  const rows = await sweep(page, counts, photos); await page.close();
  const OLD = { 36: "36", 42: "42", 43: "42+1", 45: "43+2", 50: "43+7", 70: "43+27" };   // rows per page BEFORE the hands were reworked (measured on the old code for 1..120 lines): the closing block never moves a row or the note to another page
  const bad = (pred) => rows.filter(pred).map((x) => x.n).join(",");
  const shown = (x) => x.left.b - x.left.t > 0.01;   // a page with no empty room shows no pictures at all
  ok(rows.some((x) => !shown(x)) && rows.some(shown), `${label}: pictures appear when there is room and are left out (not squeezed to a speck) when the table fills the page`);
  ok(rows.filter(shown).every((x) => x.left.b - x.left.t >= 0.3), `${label}: a picture that is shown is never smaller than 0.3in`);
  ok(Object.entries(OLD).every(([n, shape]) => rows.find((x) => x.n === +n).shape === shape), `${label}: the table splits over pages exactly as before (${Object.keys(OLD).length} lengths checked; 42 lines still fit on one page, 43 push one row over)`);
  const tail = (x) => x.lines.slice(-2);   // the note's last two lines, the short ones the pictures stand beside
  ok(!bad((x) => shown(x) && x.lines.length === 5 && Math.min(x.left.t, x.right.t) < x.lines.at(-3).b - 0.28), `${label}: the pictures start at most 0.26in above the bottom of the note's third line (into its spacing; they stand beside the last two lines)`);
  ok(!bad((x) => shown(x) && (x.touchL || x.touchR)), `${label}: no drawn pixel of either picture comes within 0.03in of any line of the note (checked pixel by pixel, all ${rows.length} table lengths)`);
  ok(!bad((x) => x.left.b - x.left.t > 1.7 + 0.01), `${label}: never taller than 1.7in`);
  ok(rows.filter((x) => x.body.b - x.note.b > 1.2 + 0.2).every((x) => x.left.b - x.left.t > 0.99), `${label}: with plenty of empty room they are as big as before`);
  ok(rows.some((x) => { const h = x.left.b - x.left.t; return h > 0.2 && h < 1.0; }), `${label}: with little empty room they become small and still fit (instead of overlapping)`);
  ok(!bad((x) => x.note.t < x.table.b), `${label}: the note starts under the table (never over it)`);
  ok(!bad((x) => shown(x) && Math.max(x.left.b, x.right.b) > x.body.b + 0.14), `${label}: the pictures stay inside the page body (all ${rows.filter(shown).length} pages that show them)`);
  ok(!bad((x) => shown(x) && Math.max(x.left.b, x.right.b) > x.frameInnerBottom - 0.05), `${label}: the pictures stay above the frame's lower line (closest ${Math.min(...rows.filter(shown).map((x) => x.frameInnerBottom - Math.max(x.left.b, x.right.b))).toFixed(2)}in; the printed design leaves 0.07in)`);
  ok(!bad((x) => shown(x) && (x.left.l < minX - 0.01|| x.right.r > 9 - minX + 0.01)), `${label}: the pictures keep ${minX}in away from the page edges${label === "Rich Festive" ? " (the gold corner scrolls)" : ""}`);
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
