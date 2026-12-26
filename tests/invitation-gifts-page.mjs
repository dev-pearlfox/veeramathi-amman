// Page 10 (gifts in kind) of the invitation booklet. "Rich Festive" draws the rows as picture cards (invitation-gifts.css); every other print keeps the boxed table.
// Real code and real styles (invitation-text.js, invitation-pages.js, invitation.css, invitation-festive.css, invitation-gifts.css) on the 2026 text typed in the project.
// Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium.   node tests/invitation-gifts-page.mjs
import fs from "fs";
import { launch, openGiftsPage } from "./invitation-render.mjs";
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const PLACES = ["சேலம்", "ஈரோடு", "குகை", "திண்டுக்கல்", "கன்னங்குறிச்சி", "க.குறிச்சி", "மாமாங்கம்", "ஓசூர்", "வாழப்பாடி", "பொள்ளாச்சி", "திருச்சி", "உடுமலைப்பேட்டை", "மேட்டூர்", "சென்னை", "சின்னமுனியப்பன்"];   // every place typed in the 2026 text
const browser = await launch();

// the picture each of the 24 items of 2026 must get, in the order of INV_TEXT.gifts[2026]
const EXPECTED = ["crown", "breakfast", "invitation", "eb-bill", "sugarcane", "pambai", "prasada-bag", "kungumam", "coconut", "water", "saree-silk", "sarees",
  "pongal", "ghee", "puliyodharai", "lemon", "pooja-set", "panchamirtham", "flowers", "banana", "focus-light", "coconut-stand", "bucket", "stool"];

const { page, errors, requests } = await openGiftsPage(browser, { year: 2026, trend: true });
const rows = await page.evaluate(() => [...document.querySelectorAll(".inv-gifts tr")].map((t) => ({ pic: t.style.getPropertyValue("--pic"), width: t.getBoundingClientRect().width / 96, right: t.getBoundingClientRect().right, item: t.querySelector(".item").textContent.slice(0, 30) })));
ok(rows.length === EXPECTED.length, `24 gift cards (${rows.length})`);
const wrong = rows.map((r, i) => [i + 1, r.pic.match(/gifts\/([\w-]+)\.jpg/)?.[1], EXPECTED[i], r.item]).filter(([, got, want]) => got !== want);
ok(wrong.length === 0, `every item gets its picture ${wrong.map((w) => `[#${w[0]} ${w[3]}: ${w[1]} not ${w[2]}]`).join(" ")}`);
const files = [...new Set(rows.map((r) => r.pic.match(/gifts\/([\w-]+\.jpg)/)[1]))];
ok(files.every((f) => fs.existsSync(`functions-dashboard/invitation/gifts/${f}`)), `all ${files.length} picture files exist`);
const all = fs.readdirSync("functions-dashboard/invitation/gifts").filter((f) => f.endsWith(".jpg"));
const weight = all.reduce((t, f) => t + fs.statSync(`functions-dashboard/invitation/gifts/${f}`).size, 0);
ok(all.length === 30 && weight < 400 * 1024, `30 small pictures, ${Math.round(weight / 1024)} KB in all (limit 400 KB: they go into the PDF, see scripts/cut-gift-pictures.py)`);
ok(files.every((f) => requests.some((u) => u.endsWith("/gifts/" + f))), "the browser really loaded every picture the page uses");

const layout = await page.evaluate(() => {
  const pageBox = document.querySelector(".inv-page").getBoundingClientRect(), box = document.querySelector(".inv-gifts-box").getBoundingClientRect(), last = [...document.querySelectorAll(".inv-gifts tr")].reduce((m, t) => Math.max(m, t.getBoundingClientRect().bottom), 0);
  const title = document.querySelector(".inv-title").getBoundingClientRect();
  return { right: box.right, boxWidth: box.width / 96, bottomOnPage: (last - pageBox.top) / 96, titleTop: (title.top - pageBox.top) / 96, titleLeft: (title.left - pageBox.left) / 96, titleRight: (title.right - pageBox.left) / 96, firstCardTop: (box.top - pageBox.top) / 96, titleHeight: title.height / 96, leftGap: (Math.min(...[...document.querySelectorAll(".inv-gifts tr")].map((t) => t.getBoundingClientRect().left)) - pageBox.left) / 96 - 0.27, rightGap: 8.72 - (Math.max(...[...document.querySelectorAll(".inv-gifts tr")].map((t) => t.getBoundingClientRect().right)) - pageBox.left) / 96 };
});
ok(rows.every((r) => r.right <= layout.right + 1), "no card runs out of the right edge (no third column)");
ok(layout.bottomOnPage <= 11.2, `the last card ends at ${layout.bottomOnPage.toFixed(2)} in from the top of the page: clear of the bottom frame and corner scrolls (limit 11.2 in; the corner scrolls start at about 11.25 in)`);
ok(layout.titleTop < 0.7 && layout.titleTop > 0.35, `the title sits at the top of the frame (${layout.titleTop.toFixed(2)} in down)`);
ok(layout.titleHeight > 0.58 && layout.titleHeight < 0.66, `the title pill is a little taller (${layout.titleHeight.toFixed(3)} in)`);
ok(layout.titleLeft > 1.9 && layout.titleRight < 7.1, `...between the two top corner flowers (${layout.titleLeft.toFixed(2)} to ${layout.titleRight.toFixed(2)} in across)`);
ok(layout.leftGap > 0.05 && layout.leftGap < 0.2 && layout.rightGap > 0.05 && layout.rightGap < 0.2, `a small gap to the gold border line (left ${layout.leftGap.toFixed(2)} in, right ${layout.rightGap.toFixed(2)} in; the line's inner edge is at 0.27 and 8.72 in)`);
ok(layout.firstCardTop > 1.1, `the first cards start below the top corner scrolls (${layout.firstCardTop.toFixed(2)} in)`);
const shown = await page.evaluate(() => document.querySelector(".inv-gifts").innerText);   // innerText leaves out what the print CSS hides
ok(!/(^|\s)திரு(மதி)?\./.test(shown), "Rich Festive: no Thiru. / Thirumathi. on the cards");
const leaked = PLACES.filter((w) => shown.includes(w));
ok(leaked.length === 0, `Rich Festive: no place names on the cards ${leaked.join(", ")}`);
ok(shown.includes("Aqua Sailem") && shown.includes("குடும்பத்தினர்") && shown.includes("பர்னிச்சர்"), "...but the business names and 'family' words stay");
const widths = rows.map((r) => r.width);
ok(Math.max(...widths) - Math.min(...widths) < 0.02 && widths[0] <= layout.boxWidth / 2 + 0.01, `every card has the same width (${Math.min(...widths).toFixed(2)} to ${Math.max(...widths).toFixed(2)} in), two columns`);
ok(!rows.some((r) => r.width > layout.boxWidth - 0.1), "no full-width card");
ok(errors.filter((e) => !e.includes("supabase")).length === 0, "no script errors");
await page.close();

// the other prints: the same table as before and no picture is even requested
const plain = await openGiftsPage(browser, { year: 2026, trend: false });
const t = await plain.page.evaluate(() => ({ table: getComputedStyle(document.querySelector(".inv-gifts")).display, tr: getComputedStyle(document.querySelector(".inv-gifts tr")).display, box: document.querySelector(".inv-gifts-box").getBoundingClientRect().height / 96, cols: getComputedStyle(document.querySelector(".inv-gifts tbody")).columnCount }));
ok(t.table === "table" && t.tr === "table-row" && t.cols === "auto", `the booklet / plain WhatsApp print keeps the boxed table (${t.table}, ${t.tr})`);
ok(Math.abs(t.box - 8.6) < 0.05, `...at its old height (${t.box.toFixed(2)} in)`);
const plainText = await plain.page.evaluate(() => document.querySelector(".inv-gifts").innerText);
ok(/திரு\./.test(plainText) && /திருமதி\./.test(plainText) && PLACES.every((w) => plainText.includes(w)), "...and still shows every Thiru. / Thirumathi. and every place");
ok(!/[{}]/.test(plainText), "...with no stray { } marks");
ok(!plain.requests.some((u) => u.includes("/invitation/gifts/")), "...and loads no gift picture at all");
await plain.page.close();

// a year with nothing typed yet: blank rows to type into, no pictures
const blank = await openGiftsPage(browser, { year: 2031, trend: true });
const b = await blank.page.evaluate(() => [...document.querySelectorAll(".inv-gifts tr")].map((t) => t.style.getPropertyValue("--pic")));
ok(b.length === 22 && b.every((p) => p === "none"), `a year with no gifts typed prints ${b.length} blank cards without pictures`);
ok(!blank.requests.some((u) => u.includes("/invitation/gifts/")), "...and loads no picture");
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
