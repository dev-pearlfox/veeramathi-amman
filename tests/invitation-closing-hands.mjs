// Page 11 (the last expenses page): the closing note and the two folded-hands pictures must never overlap each other, nor the frame, whatever the table's length.
// The REAL invitation-pages.js + invitation.css (+ invitation-festive.css for Rich Festive) drawn in a real browser, print media, with made-up expense lines.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).
// Bug found 27 Dec (owner's screenshot): with a long table the note ran down into the pictures, and in Rich Festive the pictures touched the gold corner scrolls.
// Owner's rule: the page flow must NOT change (no row, no text moves to another sheet); only the pictures give way, by getting smaller in the empty area.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
// the three numbers of the colour women (functions-dashboard/invitation.css; set with scripts/women-fit.html): the checks below follow them, so changing them is one edit
const cssText = readFileSync("functions-dashboard/invitation.css", "utf8"), cssNum = (name, unit = "") => parseFloat(cssText.match(new RegExp(`${name}: (-?[\\d.]+)${unit}`))[1]);
const GROW = cssNum("--hands-grow"), DROP = cssNum("--hands-drop", "px") / 96, OUT = cssNum("--hands-out", "px") / 96;   // size factor, inches down, inches towards the page's outer edge
const FACES = [500, 600, 700, 800].map((w) => `@font-face { font-family: "Noto Sans Tamil"; font-weight: ${w}; src: url(fonts/NotoSansTamil-${w}.ttf); }`).join("\n");
const fixture = (cls) => `<!doctype html><meta charset=utf-8><link rel=stylesheet href="style.css"><link rel=stylesheet href="invitation.css"><link rel=stylesheet href="invitation-share.css"><link rel=stylesheet href="invitation-festive.css"><style>${FACES}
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
    // the lowest VISIBLE pixel (at least half opaque: alpha > 127) of a picture, in inches from the page's top: the pictures end in a long fade (the last rows are a haze of about 16% that nobody sees), so neither their box nor a faint haze says what is seen
    const drawnBottom = (sel) => { const im = document.querySelector(sel), b = im.getBoundingClientRect(); if (!im.naturalWidth || b.width < 2) return 0; const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const cx = c.getContext("2d"); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, c.width, c.height).data; for (let y = c.height - 1; y >= 0; y--) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 127) return (b.top + (y + 1) / c.height * b.height - pg.top) / 96; return 0; };
    // where a picture would be without the owner's 11 Jan enlargement (its transform switched off for a moment)
    const plain = (sel) => { const im = document.querySelector(sel), keep = im.style.transform; im.style.transform = "none"; const b = im.getBoundingClientRect(); im.style.transform = keep; return { l: (b.left - pg.left) / 96, r: (b.right - pg.left) / 96, t: (b.top - pg.top) / 96, b: (b.bottom - pg.top) / 96 }; };
    const r = (b) => ({ l: (b.left - pg.left) / 96, t: (b.top - pg.top) / 96, r: (b.right - pg.left) / 96, b: (b.bottom - pg.top) / 96 });
    out.push({ n, pages: pages.length, shape: pages.map((p) => p.frags[0].end - p.frags[0].start).join("+"), table: r(g(".inv-expenses")), note: r(g(".inv-note p")), lines: (() => { const rg = document.createRange(); rg.selectNodeContents(document.querySelector(".inv-note p")); const L = []; for (const c of rg.getClientRects()) { if (c.width < 2) continue; const q = L.find((m) => Math.abs(m.top - c.top) < 6); if (q) { q.left = Math.min(q.left, c.left); q.right = Math.max(q.right, c.right); q.bottom = Math.max(q.bottom, c.bottom); } else L.push({ left: c.left, right: c.right, top: c.top, bottom: c.bottom }); } return L.sort((m, n) => m.top - n.top).map(r); })(), left: r(g(".inv-namaste")), right: r(g(".inv-namaste-r")), touchL: touches(".inv-namaste", lineRects), touchR: touches(".inv-namaste-r", lineRects), plainL: plain(".inv-namaste"), plainR: plain(".inv-namaste-r"), frameInnerBottom: (fr.bottom - bw - pg.top) / 96, drawnB: Math.max(drawnBottom(".inv-namaste"), drawnBottom(".inv-namaste-r")), body: r(g(".inv-body")) });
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
  // Owner, 11 Jan: the colour women are 10% bigger and 10px lower, the outer edge and the page unchanged, but only where the room is tight (1.3in or less: the real page, 31 lines, 1.19in)
  const tight = (x) => photos && shown(x) && x.plainL.b - x.plainL.t <= 1.3, near = (a, b, e = 0.006) => Math.abs(a - b) <= e;
  if (photos) {
    ok(rows.some(tight) && rows.some((x) => shown(x) && !tight(x)) && tight(rows.find((x) => x.n === 31)) && !tight(rows.find((x) => x.n === 30)), `${label}: the real page (31 table lines) is a tight page; 30 lines is not`);
    ok(rows.filter(tight).every((x) => near((x.left.b - x.left.t) / (x.plainL.b - x.plainL.t), GROW, 0.004) && near((x.right.b - x.right.t) / (x.plainR.b - x.plainR.t), GROW, 0.004)), `${label}: on a tight page both women are ${Math.round((GROW - 1) * 100)}% bigger (${rows.filter(tight).length} lengths)`);
    ok(rows.filter(tight).every((x) => near(x.left.b - x.plainL.b, DROP) && near(x.right.b - x.plainR.b, DROP)), `${label}: ...and their feet are ${Math.round(DROP * 96)}px (${DROP.toFixed(3)}in) lower`);
    ok(rows.filter(tight).every((x) => near(x.left.l, x.plainL.l - OUT) && near(x.right.r, x.plainR.r + OUT)), `${label}: ...and their outer edges are ${OUT ? Math.round(OUT * 96) + "px further out" : "where they were (they grow inward)"}`);
    ok(rows.filter((x) => shown(x) && !tight(x)).every((x) => near(x.left.t, x.plainL.t, 0.001) && near(x.left.b, x.plainL.b, 0.001) && near(x.right.t, x.plainR.t, 0.001) && near(x.right.b, x.plainR.b, 0.001)), `${label}: with more room (${rows.filter((x) => shown(x) && !tight(x)).length} lengths) they keep the size and place they always had`);
  } else {
    ok(rows.filter(shown).every((x) => near(x.left.t, x.plainL.t, 0.001) && near(x.left.b, x.plainL.b, 0.001) && near(x.right.b, x.plainR.b, 0.001)), `${label}: the line drawings are not enlarged or moved`);
  }
  ok(!bad((x) => shown(x) && x.lines.length === 5 && Math.min(x.left.t, x.right.t) < x.lines.at(-3).b - 0.46), `${label}: the pictures start at most 0.44in above the bottom of the note's third line (into its spacing; they stand beside the last two lines)`);
  ok(!bad((x) => shown(x) && (x.touchL || x.touchR)), `${label}: no drawn pixel of either picture comes within 0.03in of any line of the note (checked pixel by pixel, all ${rows.length} table lengths)`);
  ok(!bad((x) => !tight(x) && x.left.b - x.left.t > 1.7 + 0.01), `${label}: never taller than 1.7in (on a tight page the owner's size applies: the check above)`);
  ok(rows.filter((x) => x.body.b - x.note.b > 1.2 + 0.2).every((x) => x.left.b - x.left.t > 0.99), `${label}: with plenty of empty room they are as big as before`);
  ok(rows.some((x) => { const h = x.left.b - x.left.t; return h > 0.2 && h < 1.0; }), `${label}: with little empty room they become small and still fit (instead of overlapping)`);
  ok(!bad((x) => x.note.t < x.table.b), `${label}: the note starts under the table (never over it)`);
  // Owner, 11 Jan: on a tight page (the real page 11) the colour women stand as the owner set them with scripts/women-fit.html (now 157% bigger, 65px lower, 16px out): on top of the gold corner scrolls and past the frame's lower line, on purpose.
  // So the three rules below (body, frame line, corner clearance) guard the pages with more room, and the tight pages get rules of their own: nothing cut off by the page, and nothing near the page number in the middle.
  ok(!bad((x) => shown(x) && !tight(x) && x.drawnB > x.body.b + 0.25), `${label}: the visible pictures stay inside the page body (all ${rows.filter((x) => shown(x) && !tight(x)).length} pages with more room)`);
  ok(!bad((x) => shown(x) && !tight(x) && x.drawnB > x.frameInnerBottom - 0.02), `${label}: the visible pictures stay above the frame's lower line, never touching it (closest ${Math.min(...rows.filter((x) => shown(x) && !tight(x)).map((x) => x.frameInnerBottom - x.drawnB)).toFixed(2)}in; the printed design leaves 0.07in)`);
  ok(!bad((x) => shown(x) && !tight(x) && (x.left.l < minX - 0.01|| x.right.r > 9 - minX + 0.01)), `${label}: the pictures keep ${minX}in away from the page edges${label === "Rich Festive" ? " (the gold corner scrolls)" : ""}`);
  ok(!bad((x) => tight(x) && (x.drawnB > 12 - 0.02 || x.left.l < 0 || x.right.r > 9)), `${label}: on a tight page the owner's pictures are not cut off by the page (lowest visible pixel ${Math.max(...rows.filter(tight).map((x) => x.drawnB)).toFixed(2)}in of 12in)`);
  ok(!bad((x) => tight(x) && (x.left.r > 3 || x.right.l < 6)), `${label}: ...and each stays in its own outer third of the page, nowhere near the page number in the middle`);
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
