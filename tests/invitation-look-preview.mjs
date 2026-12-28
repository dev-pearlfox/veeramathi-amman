// "Show pages" (owner request 11 Jan): the button opens the four choices; Normal, Color and Rich Festive then show the pages ON SCREEN in that look (the WhatsApp
// print's own pages and styles), with a Back button; "Invitation printing" shows the printer's sheets and "Pages for editing" the editing pages. The print is unchanged.
// REAL overlay markup and link tags (index.html), REAL styles and scripts (invitation*.css / *.js) in a real browser; only the booklet's data is made up.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).   node tests/invitation-look-preview.mjs
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const D = "functions-dashboard/", read = (f) => readFileSync(D + f, "utf8"), html = read("index.html");

// the real overlay block of index.html (matched <div> to </div>) and the real invitation link tags
const at = html.indexOf('<div id="inv-overlay"'); let depth = 0, end = at;
for (const m of html.slice(at).matchAll(/<div\b|<\/div>/g)) { depth += m[0] === "</div>" ? -1 : 1; if (depth === 0) { end = at + m.index + 6; break; } }
const overlay = html.slice(at, end);
const links = [...html.matchAll(/<link[^>]*href="invitation[^"]*\.css[^"]*"[^>]*>/g)].map((m) => m[0]);
const FACES = [500, 600, 700, 800].map((w) => `@font-face { font-family: "Noto Sans Tamil"; font-weight: ${w}; src: url(fonts/NotoSansTamil-${w}.ttf); }`).join("\n");
const FIXTURE = `<!doctype html><meta charset=utf-8><link rel=stylesheet href="style.css">${links.join("")}<style>${FACES}</style>
<body><div id=inv-pills></div><button id=inv-preview></button><p id=inv-hint></p>${overlay}
<script>var SUPABASE_URL="x",SUPABASE_ANON_KEY="y";window.supabase={createClient:()=>({auth:{}})};</script>
<script src="../money-format.js"></script><script src="core.js"></script><script src="invitation-text.js"></script><script src="invitation-pages.js"></script><script src="invitation-cover.js"></script><script src="invitation-thumb.js"></script><script src="invitation-rail.js"></script><script src="invitation-preload.js"></script><script src="invitation.js"></script>`;

// ---- static: how the files are put together
const share = read("invitation-share.css"), festive = read("invitation-festive.css"), gifts = read("invitation-gifts.css"), thumb = read("invitation-thumb.css"), base = read("invitation.css");
ok(["invitation-share.css", "invitation-festive.css", "invitation-gifts.css", "invitation-thumb.css"].every((f) => links.some((l) => l.includes(f) && /media="print"/.test(l) && /data-inv-look/.test(l))), "index.html: the four look sheets load with media=\"print\" and the mark data-inv-look");
ok(links.findIndex((l) => l.includes("invitation.css")) < links.findIndex((l) => l.includes("invitation-share.css")) && links.findIndex((l) => l.includes("invitation-share.css")) < links.findIndex((l) => l.includes("invitation-festive.css")), "index.html: invitation.css, then invitation-share.css, then the looks (the order the rules rely on)");
ok(![festive, gifts, thumb, share].some((s) => /@media/.test(s.replace(/\/\*[\s\S]*?\*\//g, ""))), "the look sheets have no @media wrapper of their own: the link's media decides (so they can apply on screen)");
ok(!/body\.inv-(sharing|festive|trend|looking)/.test(base.replace(/\/\*[\s\S]*?\*\//g, "")), "invitation.css (always on screen) holds no look rule: they all live in the look sheets");
ok([share, festive, gifts].every((s) => s.split("\n").filter((l) => /^[^\s\/*@}].*\{/.test(l)).every((l) => /^(body\.inv-(sharing|festive|looking|trend)|:root|\.inv-art|@)/.test(l))), "every rule of the look sheets starts with a look class: none can touch the app");

const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
async function open(width = 1200) {
  const page = await browser.newPage({ viewport: { width: width, height: 900 } }), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/functions-dashboard/_look.html", (r) => r.fulfill({ contentType: "text/html", body: FIXTURE }));
  await page.goto("http://localhost:8099/functions-dashboard/_look.html", { waitUntil: "load" });
  await page.evaluate(() => {
    functionsList = [{ id: "f1", year: 2026, name: "Test" }];
    window.functionLabel = (f) => "Test " + f.year;
    // the booklet: 3 real pages (cover with both pictures of the woman, an expenses page with the closing note, a plain page) + 1 padding page, in two sheets
    const cover = invPage(1, `<img class="inv-art-bw" alt="" src="invitation/namaste.png"><img class="inv-art-color" alt="" src="invitation/namaste.png"><p>Cover</p>`);
    window.buildInvitation = () => { window.invExpenseRows = () => Array.from({ length: 20 }, (_, i) => ["Item " + (i + 1), 1000 + i]); const f = functionsList[0], pg = invFlow([invExpenseSection(f)]);
      const p2 = invPage(2, invBlock(pg.at(-1).frags[0]) + invClosing(f)), p3 = invPage(3, "<p>Plain</p>"), pad = invPage(4, "", { padding: true });
      return { pageCount: 4, sheets: `<div class="inv-sheet-wrap"><div class="inv-sheet">${pad}${cover}</div></div><div class="inv-sheet-wrap"><div class="inv-sheet">${p2}${p3}</div></div>` }; };
    invFunctionId = "f1"; renderInvitationCard();
  });
  await page.evaluate(() => openInvitationPreview()); await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}
const state = (page) => page.evaluate(() => {
  const vis = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0; };
  const first = document.querySelectorAll("#inv-share .inv-page")[1];   // page 2: the cover draws its own picture as the background
  return { look: invLook, body: [...document.body.classList].filter((c) => c !== "inv-open").join(" "), media: [...document.querySelectorAll("link[data-inv-look]")].map((l) => l.media).join(), shareVisible: vis("inv-share"), sheetsVisible: vis("inv-sheets"),
    pages: document.querySelectorAll("#inv-share .inv-page").length, bg: first ? getComputedStyle(first).backgroundImage : "", photos: document.querySelectorAll("#inv-share .inv-namaste-photo").length,
    photoLoaded: [...document.querySelectorAll("#inv-share .inv-namaste-photo")].every((i) => i.naturalWidth > 0), title: document.getElementById("inv-bar-title").textContent, back: vis("inv-look-back"),
    locked: ["inv-prev", "inv-next", "inv-zoom-out", "inv-zoom-fit", "inv-zoom-in", "inv-bar-edit", "inv-bar-download"].map((id) => document.getElementById(id).disabled).join(), overlay: document.getElementById("inv-overlay").className,
    pageW: first ? first.getBoundingClientRect().width : 0, boxW: document.getElementById("inv-share").clientWidth, zoom: getComputedStyle(document.documentElement).getPropertyValue("--inv-look-zoom"),
    blackArt: document.querySelector("#inv-share .inv-art-bw") ? getComputedStyle(document.querySelector("#inv-share .inv-art-bw")).display : "-", colorArt: document.querySelector("#inv-share .inv-art-color") ? getComputedStyle(document.querySelector("#inv-share .inv-art-color")).display : "-" };
});
// the WhatsApp thumbnail sheet (invitation-thumb.js) in the on-screen look: is it the first sheet, how big does it show, does it fit the box
const thumbInfo = (page) => page.evaluate(() => { const box = document.getElementById("inv-share"), t = box.querySelector(".inv-thumb"), r = t?.getBoundingClientRect();
  return { count: box.querySelectorAll(".inv-thumb").length, first: box.firstElementChild?.classList.contains("inv-thumb") ?? false, kids: box.children.length, shown: !!t && getComputedStyle(t).display !== "none" && r.width > 0,
    w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, boxW: box.clientWidth, left: r ? Math.round(r.left) : 0, pic: !!t && t.querySelector(".inv-th-stage img")?.complete && t.querySelector(".inv-th-stage img").naturalWidth > 0 }; });
const pick = async (page, id) => { await page.click("#inv-view-toggle"); await page.click("#" + id); await page.waitForFunction(() => !invPrintBusy, null, { timeout: 30000 }); await page.waitForTimeout(250); };

{
  const { page, errors } = await open();
  const s0 = await state(page);
  ok(s0.look === null && s0.media === "print,print,print,print" && s0.sheetsVisible && !s0.shareVisible && !s0.back, "before anything: the editing view, the look sheets are print-only, no Back button");
  ok(await page.textContent("#inv-view-toggle") === "Show pages", "the button reads \"Show pages\"");

  // Show pages is a dropdown with a chevron (30 Dec); Print asks nothing
  const menuInfo = () => page.evaluate(() => { const m = document.getElementById("inv-view-menu"), r = m.getBoundingClientRect(), btn = document.getElementById("inv-view-toggle");
    const shown = getComputedStyle(m).display !== "none"; return { shown, expanded: btn.getAttribute("aria-expanded"), chevron: !!btn.querySelector("svg.inv-chevron"), inside: !shown || (r.left >= 0 && r.right <= innerWidth && r.top >= btn.getBoundingClientRect().bottom - 1),
      names: [...m.querySelectorAll("strong")].map((e) => e.textContent), checked: [...m.querySelectorAll("[aria-checked=true] strong")].map((e) => e.textContent).join(), dialog: !!document.getElementById("inv-choose") }; });
  const m0 = await menuInfo();
  ok(!m0.shown && m0.expanded === "false" && m0.chevron && !m0.dialog, "Show pages: a button with a chevron; its dropdown is closed; the old Print chooser dialog is gone");
  await page.click("#inv-view-toggle");
  const m1 = await menuInfo();
  ok(m1.shown && m1.expanded === "true" && m1.inside, "Show pages opens a dropdown under the button, inside the window");
  ok(m1.names.join("|") === "Pages for editing|Invitation printing|WhatsApp sharing - Normal|WhatsApp sharing - Color|WhatsApp sharing - Rich Festive" && m1.checked === "Invitation printing", `the five views are there, the one shown now has the tick (${m1.checked})`);
  await page.keyboard.press("Escape");
  ok(!(await menuInfo()).shown && await page.evaluate(() => document.getElementById("inv-overlay").classList.contains("open")), "Esc closes the dropdown only (the preview stays open)");
  await page.click("#inv-view-toggle"); await page.click(".inv-bar-title");
  ok(!(await menuInfo()).shown, "a click anywhere else closes the dropdown");
  await page.click("#inv-view-toggle"); await page.click("#inv-view-toggle");
  ok(!(await menuInfo()).shown, "the button again closes it");

  // the rail on the left (30 Dec): the printer's sheets, then single pages
  const railInfo = () => page.evaluate(() => { const b = [...document.querySelectorAll("#inv-rail button")], rail = document.getElementById("inv-rail").getBoundingClientRect(), box = document.getElementById(invLook ? "inv-share" : "inv-sheets").getBoundingClientRect();
    return { texts: b.map((x) => x.textContent).join(","), current: b.findIndex((x) => x.classList.contains("current")) + 1, aria: b.filter((x) => x.getAttribute("aria-current")).length, names: b.map((x) => x.title).join(" / "), railRight: Math.round(rail.right), boxLeft: Math.round(box.left), railW: Math.round(rail.width), railH: Math.round(rail.height), boxH: Math.round(box.height), size: b[0] ? Math.round(b[0].getBoundingClientRect().width) : 0 }; });
  const r0 = await railInfo();
  ok(r0.texts === "1,2" && r0.current === 1 && r0.aria === 1 && /Sheet 1, pages 4 \| 1/.test(r0.names), `rail, printer's sheets: one button per sheet (${r0.texts}), the first is current, the hover text names the pages (${r0.names.slice(0, 40)})`);
  ok(r0.railRight <= r0.boxLeft && r0.railW >= 50 && r0.railH === r0.boxH, `the rail stands on the left of the pages, as tall as they are (rail ends at ${r0.railRight}px, pages start at ${r0.boxLeft}px)`);
  await page.click("#inv-rail button[data-n='2']");
  ok((await page.evaluate(() => invPageNo)) === 2 && (await railInfo()).current === 2, "a click on 2 goes to sheet 2 and the rail marks it");
  await pick(page, "inv-view-pages");
  const r1 = await railInfo();
  ok(r1.texts === "1,2,3,4" && r1.current === 2 && r1.aria === 1, `rail, single pages: one button per page (${r1.texts}), the mark stays on the page you were on (page ${r1.current})`);
  await page.click("#inv-rail button[data-n='3']");
  ok((await page.evaluate(() => invPageNo)) === 3 && (await railInfo()).current === 3, "a click on 3 goes to page 3");
  await page.evaluate(() => { document.getElementById("inv-sheets").scrollTo({ top: 0, behavior: "instant" }); });
  await page.waitForFunction(() => document.querySelector("#inv-rail .current")?.dataset.n === "1");
  ok(true, "scrolling the pages by hand moves the mark in the rail (back to 1)");
  await pick(page, "inv-view-booklet");

  // Print asks nothing: what is on screen is printed (the printer's sheets here), straight away
  await page.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push({ body: [...document.body.classList].filter((c) => c !== "inv-open").join(" "), kids: document.querySelectorAll("#inv-share > *").length }); });
  await page.click("#inv-bar-print");
  await page.waitForFunction(() => window.__printed.length === 1);
  const pb = await page.evaluate(() => ({ printed: window.__printed[0], chooser: !!document.getElementById("inv-choose") || document.querySelector(".inv-view-menu.open") !== null, title: document.getElementById("inv-bar-print").title }));
  ok(pb.printed.body === "inv-printing" && !pb.chooser, "Print, the printer's sheets on screen: the print opens at once, no question");
  ok(/booklet sheets/.test(pb.title), `the Print button says what it prints (\"${pb.title}\")`);
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));

  // Rich Festive on screen
  await pick(page, "inv-view-trend");
  const t = await state(page);
  ok(t.look === "trend" && /inv-looking/.test(t.body) && /inv-sharing/.test(t.body) && /inv-festive/.test(t.body) && /inv-trend/.test(t.body) && !/inv-printing/.test(t.body), `Rich Festive: the look classes are on the page and the print class is not (${t.body})`);
  ok(t.media === "all,all,all,all", "Rich Festive: the four look sheets apply on screen now (media=all)");
  ok(t.shareVisible && !t.sheetsVisible, "Rich Festive: the look's pages are shown, the editing sheets are hidden");
  ok(t.pages === 3, `Rich Festive: 3 pages, in order, the blank padding page left out (${t.pages})`);
  const th = await thumbInfo(page);
  ok(th.count === 1 && th.first && th.kids === 4 && th.shown && th.pic, `Rich Festive (30 Dec): the small thumbnail sheet is shown FIRST, then the 3 pages (${th.kids} sheets, picture loaded ${th.pic})`);
  ok(th.w > 0 && th.w <= th.boxW && Math.abs(th.w / th.h - 12 / 3.65) < 0.02, `Rich Festive: the thumbnail sheet fits the box and keeps its 12 x 3.65 in shape (${th.w} x ${th.h}px in a ${th.boxW}px box)`);
  ok(/invitation\/parchment/.test(t.bg), `Rich Festive: the page has the parchment picture as its background (${t.bg.slice(0, 80)})`);
  ok(t.photos === 2 && t.photoLoaded, `Rich Festive: the colour women are in (${t.photos}) and loaded`);
  ok(t.colorArt !== "none" && t.blackArt === "none", `Rich Festive: the colour picture shows, the black drawing does not (${t.colorArt} / ${t.blackArt})`);
  ok(/ - Rich Festive$/.test(t.title) && t.back && /looking/.test(t.overlay), `the bar names the look and has a Back button ("${t.title}")`);
  ok(t.locked === "true,true,true,true,true,true,true", "the editing view's buttons (Prev, Next, zoom, Edit, Download) are off while a look is shown");
  ok(t.pageW > 0 && t.pageW <= t.boxW && +t.zoom === 1, `a wide window shows the page at its true size (page ${Math.round(t.pageW)}px in a ${t.boxW}px box)`);
  await page.screenshot({ path: "/tmp/look-trend.png" });
  const lr = await railInfo();
  ok(lr.texts === "T,1,2,3" && lr.current === 1 && /thumbnail/i.test(lr.names), `rail, Rich Festive: T for the thumbnail sheet, then the pages (${lr.texts}), T is current at the top`);
  ok(lr.railRight <= lr.boxLeft && lr.railH === lr.boxH, "rail, a look: on the left of the pages too");
  await page.click("#inv-rail button[data-n='4']");
  ok((await railInfo()).current === 4, "a click on page 3 marks it at once");
  await page.waitForFunction(() => document.getElementById("inv-share").scrollTop > 100);
  await page.waitForFunction(() => !invGliding);
  ok((await railInfo()).current === 4 && await page.evaluate(() => { const box = document.getElementById("inv-share"), u = box.children[3]; return Math.abs(u.getBoundingClientRect().top - box.getBoundingClientRect().top) < 60 || box.scrollTop + box.clientHeight >= box.scrollHeight - 2; }), "the look scrolled to that page and the mark stayed there");
  await page.evaluate(() => { document.getElementById("inv-share").scrollTo({ top: 0, behavior: "instant" }); });
  await page.waitForFunction(() => document.querySelector("#inv-rail .current")?.dataset.n === "1");
  ok(true, "scrolling the look by hand moves the mark (back to T)");
  // Print from the look: the Rich Festive print opens at once, and the look is back on screen afterwards
  await page.evaluate(() => { window.__printed = []; });
  await page.click("#inv-bar-print");
  await page.waitForFunction(() => window.__printed.length === 1);
  const pl = await page.evaluate(() => ({ printed: window.__printed[0], title: document.getElementById("inv-bar-print").title }));
  ok(pl.printed.body === "inv-printing inv-sharing inv-festive inv-trend" && pl.printed.kids === 4, `Print while Rich Festive is shown: that one is printed, thumbnail sheet first (${pl.printed.kids} sheets)`);
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await page.waitForFunction(() => invLook === "trend" && document.querySelectorAll("#inv-share > *").length === 4);
  const back = await state(page);
  ok(back.look === "trend" && /inv-looking/.test(back.body) && !/inv-printing/.test(back.body) && /Rich Festive/.test(await page.evaluate(() => document.getElementById("inv-bar-print").title)), "after the print the Rich Festive look is back on screen, and the Print button names it");

  // Color, then Normal
  await pick(page, "inv-view-festive");
  const c = await state(page);
  ok((await thumbInfo(page)).count === 0, "Color: no thumbnail sheet (only Rich Festive has it, as in the print)");
  ok(c.look === "festive" && /inv-festive/.test(c.body) && !/inv-trend/.test(c.body) && /radial-gradient/.test(c.bg) && c.photos === 2, "Color: the colour look without the Rich Festive frame, with the colour women");
  await pick(page, "inv-view-share");
  const n = await state(page);
  ok((await thumbInfo(page)).count === 0, "Normal: no thumbnail sheet");
  ok(n.look === "share" && /inv-sharing/.test(n.body) && !/inv-festive/.test(n.body) && !/radial-gradient/.test(n.bg) && n.photos === 0 && / - Normal$/.test(n.title), "Normal: black on white, the line drawings of the women, no festive colour");
  ok(n.media === "all,all,all,all" && n.pages === 3, "Normal: the pages are shown the same way (3 pages), one look after the other, no leftovers");

  // Back
  await page.click("#inv-look-back");
  const b = await state(page);
  ok(b.look === null && !/inv-(looking|sharing|festive|trend)/.test(b.body) && b.media === "print,print,print,print", `Back: the look classes are off and the sheets are print-only again (${b.body || "no classes"})`);
  ok(b.sheetsVisible && !b.shareVisible && b.pages === 0 && !b.back, "Back: the editing pages are shown, #inv-share is empty, no Back button");
  ok(!/ - /.test(b.title) && /^Invitation: /.test(b.title) && b.locked === s0.locked, `Back: the title and the editing buttons are back ("${b.title}")`);

  // the printer's sheets and the editing pages from the same button
  await pick(page, "inv-view-booklet");
  ok((await state(page)).overlay.includes("sheet-view") && (await state(page)).look === null, "\"Invitation printing\": the printer's sheets (18 x 12 in), no look");
  await pick(page, "inv-view-trend"); await pick(page, "inv-view-pages");
  const pg = await state(page);
  ok(pg.look === null && !pg.overlay.includes("sheet-view") && pg.sheetsVisible && pg.media === "print,print,print,print", "\"Pages for editing\": leaves the look and shows single pages");

  // Close while a look is shown
  await pick(page, "inv-view-festive"); await page.click("#inv-bar-close");
  const cl = await state(page);
  ok(cl.look === null && cl.body === "" && cl.media === "print,print,print,print" && cl.pages === 0, "Close while a look is shown: everything is put back");
  ok(errors.length === 0, "no script error all along" + (errors.length ? ": " + errors[0] : ""));
  await page.close();
}

// ---- a narrow window (a phone): each page is shrunk to the window's width, and follows it when the window changes
{
  const { page } = await open(420);
  await pick(page, "inv-view-share");
  const a = await state(page);
  ok(a.pageW > 0 && a.pageW <= a.boxW && +a.zoom < 1 && +a.zoom >= 0.2, `a narrow window: the page is shrunk to fit (page ${Math.round(a.pageW)}px in a ${a.boxW}px box, zoom ${(+a.zoom).toFixed(2)})`);
  await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(200);
  const b = await state(page);
  ok(b.pageW <= b.boxW && b.pageW > a.pageW, `...and follows the window when it grows (${Math.round(a.pageW)}px, then ${Math.round(b.pageW)}px)`);
  await page.setViewportSize({ width: 420, height: 900 }); await pick(page, "inv-view-trend");
  const tn = await thumbInfo(page);
  ok(tn.first && tn.w > 0 && tn.w <= tn.boxW && tn.left >= 0, `a narrow window: the thumbnail sheet is shrunk to fit too (${tn.w}px in a ${tn.boxW}px box, left edge ${tn.left}px)`);
  await page.close();
}

// ---- the print is as it was: it sees the print classes, print-only look sheets, the thumbnail sheet for Rich Festive, and starts from the editing view
{
  const { page, errors } = await open();
  await page.evaluate(() => { window.__prints = []; window.print = () => { const share = [...document.querySelectorAll("#inv-share > *")];
    window.__prints.push({ body: [...document.body.classList].filter((c) => c !== "inv-open").join(" "), media: [...document.querySelectorAll("link[data-inv-look]")].map((l) => l.media).join(), kids: share.length, firstIsThumb: share[0]?.classList.contains("inv-thumb") || !!share[0]?.querySelector?.(".inv-th-stage") }); }; });
  const printNow = async (mode) => { await page.evaluate((m) => printInvitation(m), mode); await page.evaluate(() => window.dispatchEvent(new Event("afterprint"))); };
  await printNow("trend"); await printNow("festive"); await printNow("share"); await printNow("booklet");
  const pr = await page.evaluate(() => window.__prints);
  ok(pr[0].body === "inv-printing inv-sharing inv-festive inv-trend" && pr[1].body === "inv-printing inv-sharing inv-festive" && pr[2].body === "inv-printing inv-sharing" && pr[3].body === "inv-printing", `print classes unchanged: ${pr.map((p) => p.body.replace(/inv-/g, "")).join(" | ")}`);
  ok(pr.every((p) => p.media === "print,print,print,print"), "while printing the look sheets are print-only (as the browser prints them)");
  ok(pr[0].kids === 4 && pr[1].kids === 3 && pr[2].kids === 3, `Rich Festive print: the thumbnail sheet first, then the 3 pages (${pr[0].kids}); Color and Normal: 3 pages (${pr[1].kids}, ${pr[2].kids})`);
  const after = await state(page);
  ok(after.body === "" && after.pages === 0, "after the print everything is cleaned up");

  // printing while a look is on screen: the look is left first, the print is the normal print
  await pick(page, "inv-view-trend");
  await page.evaluate(() => printInvitation("festive")); const mid = await page.evaluate(() => window.__prints.at(-1));
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  const post = await state(page);
  ok(!/inv-looking/.test(mid.body) && mid.body === "inv-printing inv-sharing inv-festive" && mid.media === "print,print,print,print" && mid.kids === 3, "print from a look: the look is left first, then the normal print runs");
  ok(post.look === null && post.body === "" && post.sheetsVisible && post.pages === 0, "...and afterwards the editing view is shown");
  ok(errors.length === 0, "no script error in the print path" + (errors.length ? ": " + errors[0] : ""));
  await page.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
