// scripts/women-fit.html (owner request 11 Jan): the page where the owner drags and resizes the two colour women of invitation page 11 and copies the numbers.
// It must draw the REAL page 11, set exactly the three CSS numbers the booklet uses (--hands-grow / --hands-drop / --hands-out), and stay out of the website.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).   node tests/women-fit-tool.mjs
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const css = readFileSync("functions-dashboard/invitation.css", "utf8"), build = readFileSync("scripts/build-site.sh", "utf8");
const num = (name, unit = "") => parseFloat(css.match(new RegExp(`${name}: (-?[\\d.]+)${unit}`))[1]);
const saved = { grow: num("--hands-grow"), drop: num("--hands-drop", "px"), out: num("--hands-out", "px") };
ok(/rm -rf [^\n]*"\$out\/scripts"/.test(build), "the tool is in scripts/, which build-site.sh leaves out of the website");

const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } }), errors = [];
page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("http://localhost:8099/scripts/women-fit.html", { waitUntil: "load" });
await page.waitForSelector(".inv-namaste-photo"); await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {})))); await page.waitForTimeout(200);

const read = () => page.evaluate(() => {
  const h = document.querySelector(".inv-hands"), s = h.style, rect = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
  return { grow: parseFloat(s.getPropertyValue("--hands-grow")), drop: parseFloat(s.getPropertyValue("--hands-drop")), out: parseFloat(s.getPropertyValue("--hands-out")),
    L: rect(".inv-namaste:not(.inv-namaste-r)"), R: rect(".inv-namaste-r"), state: document.getElementById("state").textContent, roomy: document.getElementById("state").className === "roomy", out_text: document.getElementById("out").value,
    size: document.getElementById("size").value, down: document.getElementById("down").value, outward: document.getElementById("outward").value, photos: document.querySelectorAll(".inv-namaste-photo").length };
});
const drag = async (sel, dx, dy) => { const b = await page.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.mouse.up(); };
const LEFT = ".inv-namaste:not(.inv-namaste-r)", RIGHT = ".inv-namaste-r";

const a = await read();
ok(a.photos === 2 && a.grow === saved.grow && a.drop === saved.drop && a.out === saved.out, `it opens with the numbers now in invitation.css (size ${Math.round(a.grow * 100)}%, down ${a.drop}px, outward ${a.out}px) and both colour women`);
ok(!a.roomy && /tight page/.test(a.state), `the real page (31 lines) is a tight page: "${a.state.slice(0, 60)}..."`);
ok(a.out_text.includes(`--hands-grow: ${saved.grow}; --hands-drop: ${saved.drop}px; --hands-out: ${saved.out}px;`), "the Copy box holds the three numbers as the CSS lines to paste");

// drag the LEFT woman 20 screen px left and 10 down (the view opens at 100%: 20px out, 10px down in page pixels)
await drag(LEFT, -20, 10);
const b = await read();
ok(b.out === saved.out + 20 && b.drop === saved.drop + 10, `dragging the left woman 20 screen px left and 10 down = 20px outward and 10px down at 100% (out ${b.out}, down ${b.drop})`);
ok(Math.abs((a.L.l - b.L.l) - 20) < 1.5 && Math.abs((b.R.l - a.R.l) - 20) < 1.5, `...the left woman really moved left and the right woman right by the same 20 screen px (${(a.L.l - b.L.l).toFixed(1)}, ${(b.R.l - a.R.l).toFixed(1)})`);
ok(Math.abs((b.L.b - a.L.b) - 10) < 1.5 && Math.abs((b.R.b - a.R.b) - 10) < 1.5, `...and both 10 screen px down (${(b.L.b - a.L.b).toFixed(1)}, ${(b.R.b - a.R.b).toFixed(1)})`);
ok(+b.down === b.drop && +b.outward === b.out, "the boxes show the same numbers");

// drag the RIGHT woman 10 screen px left = towards the middle: 10px less outward
await drag(RIGHT, -10, 0);
const c = await read();
ok(c.out === b.out - 10 && c.drop === b.drop, `dragging the right woman 10 screen px towards the middle = 10px less outward (out ${c.out})`);

// wheel over a woman: size, 1% a notch, both women
const box = await page.locator(RIGHT).boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.wheel(0, -100); await page.waitForTimeout(100);
const d = await read();
ok(Math.abs(d.grow - (c.grow + 0.01)) < 0.001 && d.size === String(Math.round(d.grow * 100)), `a wheel notch up over a woman = 1% bigger (${Math.round(c.grow * 100)}% -> ${Math.round(d.grow * 100)}%)`);
ok((d.R.b - d.R.t) > (c.R.b - c.R.t) && (d.L.b - d.L.t) > (c.L.b - c.L.t), "...and both women are really taller on the page");

// typing the numbers and the slider
await page.fill("#down", "25"); await page.fill("#outward", "-6"); await page.fill("#size", "120");
await page.$eval("#size", (e) => { e.value = 120; e.dispatchEvent(new Event("input")); });
const e = await read();
ok(e.drop === 25 && e.out === -6 && Math.abs(e.grow - 1.2) < 0.001 && /--hands-grow: 1.2; --hands-drop: 25px; --hands-out: -6px;/.test(e.out_text), "typing the numbers or moving the slider changes the page and the Copy box");

// what is seen is what the booklet CSS does: outer edge of the left woman = unchanged by size, moves by exactly 'out'
await page.$eval("#size", (x) => { x.value = 100; x.dispatchEvent(new Event("input")); }); await page.fill("#down", "0"); await page.fill("#outward", "0");
const f0 = await read();
await page.fill("#outward", "30");
const f1 = await read();
ok(Math.abs((f0.L.l - f1.L.l) - 30) < 1.5 && Math.abs((f1.R.r - f0.R.r) - 30) < 1.5, `outward 30px moves each woman 30 px towards her page edge (${(f0.L.l - f1.L.l).toFixed(1)}, ${(f1.R.r - f0.R.r).toFixed(1)})`);

// zoomed in to 150%: a drag of 30 screen px is 20 page px (the left woman is the one inside the window)
await page.click("#reset"); await page.selectOption("#zoom", "1.5"); await page.waitForTimeout(300);
const z0 = await read(); await drag(LEFT, -30, 15); const z1 = await read();
ok(z1.out === z0.out + 20 && z1.drop === z0.drop + 10, `at 150% a drag of 30 screen px is 20 page px (out +${z1.out - z0.out}, down +${z1.drop - z0.drop})`);
await page.selectOption("#zoom", "1");

// Back to the saved numbers
await page.click("#reset"); const g = await read();
ok(g.grow === saved.grow && g.drop === saved.drop && g.out === saved.out, "the reset button goes back to the saved numbers");

// a roomy page: told so, and the women do not change
await page.fill("#rows", "20"); await page.dispatchEvent("#rows", "change"); await page.waitForTimeout(300);
const h0 = await read();
ok(h0.roomy && /roomy page/.test(h0.state), "20 table lines = a roomy page: the page says so");
await page.fill("#outward", "40"); const h1 = await read();
ok(Math.abs(h1.L.l - h0.L.l) < 0.5 && Math.abs(h1.R.r - h0.R.r) < 0.5, "...and the women really do not move there (the booklet keeps them as they were on roomy pages)");

// Color look draws too
await page.fill("#rows", "31"); await page.selectOption("#look", "inv-sharing inv-festive"); await page.dispatchEvent("#rows", "change"); await page.waitForTimeout(300);
const k = await read();
ok(k.photos === 2 && !k.roomy, "the Color look draws the same page with the two women");
const btn = await page.evaluate(() => { const c = getComputedStyle(document.getElementById("reset")); return { text: c.color, bg: c.backgroundColor }; });
ok(btn.text !== btn.bg, `the reset button's text can be read (text ${btn.text} on ${btn.bg})`);
ok(errors.length === 0, "no script error" + (errors.length ? ": " + errors[0] : ""));
await page.screenshot({ path: "/tmp/women-fit.png" });
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
