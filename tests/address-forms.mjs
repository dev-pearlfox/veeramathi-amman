// The two paper forms in the Admin page's Address Directory (owner request, 27 Dec; functions-dashboard/address-forms.js): the Correction form view (ONE A4 sheet per
// member: label, the member's CURRENT details, an empty box for the correct ones) and the blank New member form (its own button). Runs the REAL Admin page with a fake
// database of MADE-UP people (no real names, no sign-in): checks the tabs, one sheet per member, the printed details, "Same as Home Address", empty details (not red),
// that nothing is cut off the sheet (even a very long address), that the blank form has no current column, and that the print shows only the view on screen.
// Needs the local server on port 8099 (python3 -m http.server 8099 from the repo root).
import { launchChromium } from "./noticeboard-fake-data.mjs";
const BASE = process.env.BASE || "http://localhost:8099";
const browser = await launchChromium();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const full = { door: "12", street: "Test Street", area: "Test Area", town: "Testur", city: "Testcity", district: "Testdistrict", country: "India", state: "Tamil Nadu", pincode: "600001" };
const LONG = "N".repeat(78);
const PEOPLE = [
  { id: 1, name: "சோதனை ஒன்று", name_en: "Test One", member_group: "thalaikattu", roll_number: 1001, address: full, postal_address: null, mobile: "9876500001", mobile2: "9876500002" },
  { id: 2, name: "சோதனை இரண்டு", name_en: "Test Two", member_group: "thalaikattu", roll_number: 1002, address: full, postal_address: { ...full, door: "99", street: "Post Street" }, mobile: "9876500003", mobile2: null },
  { id: 3, name: "சோதனை மூன்று", name_en: "Test Three", member_group: "thalaikattu", roll_number: 1003, address: { ...full, street: LONG, area: LONG, town: LONG, city: LONG }, postal_address: { ...full, street: LONG, area: LONG, town: LONG, city: LONG, door: "5" }, mobile: "9876500004", mobile2: null },
  { id: 4, name: null, name_en: "Test Four", member_group: "thalaikattu", roll_number: 1004, address: null, postal_address: null, mobile: null, mobile2: null },
  { id: 5, name: "சோதனை ஐந்து", name_en: null, member_group: "others", roll_number: null, donor_no: 1, address: full, postal_address: null, mobile: "9876500005", mobile2: null },
];
const fakeSupabase = `window.supabase = { createClient() { const q = { select: () => q, order: () => q, eq: () => q, in: () => q, limit: () => q, range: () => q, then: (r) => r({ data: [], error: null }) };
  return { from: () => q, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signInWithPassword: async () => ({ data: {}, error: null }) } }; } };`;

async function openDirectory(width, height = Number(process.env.H) || 900) {   // H=1700: a tall window, to photograph a whole sheet
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route("**/cdn.jsdelivr.net/**", (r) => r.fulfill({ contentType: "application/javascript", body: r.request().url().includes("supabase") ? fakeSupabase : "window.Chart=function(){return{destroy(){},update(){}}};Chart.register=function(){};Chart.defaults={font:{},plugins:{legend:{labels:{}}}};" }));
  await page.route("**/fonts.g*/**", (r) => r.abort());
  await page.route("**/index.html", async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace(/integrity="[^"]*"/g, "") }); });
  await page.goto(BASE + "/functions-dashboard/index.html", { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.evaluate(async (people) => {
    document.getElementById("gate")?.classList.add("hidden");
    window.fetchAll = async () => ({ data: people, error: null });   // the people come from here, not from a database
    await openAddressDirectory();
  }, PEOPLE);
  await page.waitForTimeout(500);
  return page;
}
const viewState = (page) => page.evaluate(() => ({
  view: document.getElementById("ad-overlay").dataset.view,
  shown: [...document.querySelectorAll(".ad-pages")].filter((e) => !e.hidden).map((e) => e.id),
  pressed: [...document.querySelectorAll("[id^=ad-view-]")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.id),
}));

for (const [kind, width] of [["computer", 1280], ["phone", 390]]) {
  const page = await openDirectory(width);
  const first = await viewState(page);
  ok(first.view === "cards" && first.pressed.join() === "ad-view-cards" && first.shown.join() === "ad-pages-cards", `${kind}: opens on the Directory view, one tab highlighted`);
  const labels = await page.evaluate(() => [...document.querySelectorAll(".ad-views .ad-view-btn")].map((b) => b.textContent).join(" | ") + " || " + document.getElementById("ad-view-new").textContent);
  ok(labels === "Directory view | Post Address view | Correction form view || New member form", `${kind}: the tabs are "${labels}"`);

  await page.click("#ad-view-form"); await page.waitForTimeout(400);
  const form = await viewState(page);
  ok(form.view === "form" && form.pressed.join() === "ad-view-form" && form.shown.join() === "ad-pages-form", `${kind}: Correction form view: only its sheets are shown, only its tab is highlighted`);
  const m = await page.evaluate(() => {
    const pages = [...document.querySelectorAll("#ad-pages-form .ad-form-page")], texts = pages.map((p) => p.innerText), bodies = pages.map((p) => p.querySelector(".ad-form-body"));
    const rowsOf = (p, label) => [...p.querySelectorAll("th.ad-f-label")].filter((t) => t.textContent.includes(label)).map((th) => [...th.parentElement.children].map((c) => c.textContent.trim()));
    const cellsOf = (p, label) => rowsOf(p, label)[0] ?? null;   // the first row with this label: the Member rows, or the HOME one for an address line
    const probe = document.getElementById("ad-probe").offsetHeight;
    return {
      count: pages.length, rolls: pages.map((p) => cellsOf(p, "Roll No.")?.[1]),
      one: cellsOf(pages[0], "பெயர் (தமிழ்)"), mobile: cellsOf(pages[0], "வாட்ஸ்அப் எண்"), door: pages.map((p) => rowsOf(p, "கதவு எண்").map((r) => r[1])),
      sameBox: pages.map((p) => !!p.querySelector(".ad-f-same")), sameRows: pages[0].querySelector(".ad-f-same")?.rowSpan,
      red: pages.some((p) => p.querySelector(".ad-none")), writeBoxes: pages[0].querySelectorAll(".ad-f-write").length, writeEmpty: [...pages[0].querySelectorAll(".ad-f-write")].every((c) => c.textContent.trim() === ""),
      title: texts[0].includes("உறுப்பினர் விவரத் திருத்தப் படிவம்"), bi: texts[0].includes("கதவு எண்") && texts[0].includes("வீட்டு முகவரி") && texts[0].includes("அஞ்சல் முகவரி") && !/Door No\.|Home Address|Postal Address|Name \(Tamil\)|WhatsApp Number|Other Mobile/.test(texts[0]),   // the row labels are Tamil only (owner, 26 Dec)
      sign: texts[0].includes("உறுப்பினர் கையொப்பம்") && texts[0].includes("தேதி"),
      latin: pages.map((p) => (() => { const c = p.cloneNode(true); c.querySelectorAll(".ad-f-cur").forEach((e) => e.remove()); return (c.textContent.replace(/Roll No\./g, "").match(/[A-Za-z]+/g) || []).join(" "); })()),
      fits: bodies.map((b) => Math.round(b.scrollHeight * (parseFloat(b.style.zoom) || 1)) <= probe), heights: bodies.map((b) => Math.round(b.scrollHeight * (parseFloat(b.style.zoom) || 1))), probe,
      boxes: (() => { const w = pages[0].querySelector(".ad-f-write:not(.ad-f-na)"), c = getComputedStyle(w), cur = getComputedStyle(pages[0].querySelector(".ad-f-cur")); return { border: c.borderTopWidth, style: c.borderTopStyle, radius: c.borderTopLeftRadius, curBg: cur.backgroundColor }; })(),
      labelLeft: (() => { const l = pages[0].querySelector("th.ad-f-label").getBoundingClientRect().left, h = pages[0].querySelector(".ad-f-sec th").getBoundingClientRect().left; return Math.round(Math.abs(l - h)); })(), zooms: bodies.map((b) => b.style.zoom || "1"),
      pageH: pages.map((p) => Math.round(p.getBoundingClientRect().height / (parseFloat(getComputedStyle(p).zoom) || 1))),
      bodyBottomInside: pages.map((p) => { const b = p.querySelector(".ad-f-sign").getBoundingClientRect(), pr = p.getBoundingClientRect(); return b.bottom <= pr.bottom + 0.5; }),
      sideways: document.querySelector(".ad-scroll").scrollWidth > document.querySelector(".ad-scroll").clientWidth + 1,
    };
  });
  ok(m.count === 5, `${kind}: one sheet per person (${m.count} for 5 people)`);
  ok(m.rolls.join() === "1001,1002,1003,1004,D1", `${kind}: in Roll No. order, the donor last (${m.rolls.join(" ")})`);
  ok(m.one[1] === "சோதனை ஒன்று" && m.mobile[1] === "98765 00001", `${kind}: the CURRENT column has the member's own Tamil name and mobile`);
  ok(m.door[0][0] === "12" && m.door[1].join() === "12,99" && m.door[2].join() === "12,5", `${kind}: Home and Postal address lines are printed in their own rows (Door No. of person 1: ${m.door[0][0]}; person 2 Home,Postal: ${m.door[1]})`);
  ok(m.sameBox.join() === "true,false,false,false,true" && m.sameRows === 9, `${kind}: "Same as Home Address" is ONE box over nine rows when the Postal Address is the Home one (person 1 and the donor), not otherwise`);
  ok(!m.red, `${kind}: nothing is shown in red (the member is going to fill it in)`);
  ok(m.writeBoxes === 23 && m.writeEmpty, `${kind}: 23 empty boxes to write in (${m.writeBoxes})`);
  ok(m.latin.every((l) => l === ""), `${kind}: the correction forms are Tamil only, no English words anywhere except Roll No. (found: "${m.latin.filter(Boolean)[0] ?? ""}")`);
  ok(m.title && m.bi && m.sign, `${kind}: Tamil-only row labels, bilingual title, signature and date`);
  ok(m.fits.every(Boolean), `${kind}: every form fits its sheet; nothing is cut off (heights ${m.heights} of ${m.probe}; long-address form zoom ${m.zooms[2]})`);
  ok(parseFloat(m.boxes.border) >= 1 && m.boxes.style === "solid" && m.boxes.radius !== "0px" && m.boxes.curBg !== "rgba(0, 0, 0, 0)", `${kind}: the write-in boxes are visible outlined boxes (${m.boxes.border} ${m.boxes.style}, rounded ${m.boxes.radius}) and the current details sit in a grey panel`);
  ok(m.labelLeft <= 1, `${kind}: the labels line up with the section headings (off by ${m.labelLeft}px)`);
  ok(m.bodyBottomInside.every(Boolean), `${kind}: the signature boxes end inside every sheet`);
  ok(m.zooms[0] === "1" && m.zooms[1] === "1" && m.zooms[3] === "1", `${kind}: an ordinary form is NOT shrunk`);
  ok(!m.sideways, `${kind}: no sideways scrolling in the preview`);

  await page.click("#ad-view-new"); await page.waitForTimeout(300);
  const nw = await viewState(page);
  ok(nw.view === "new" && nw.pressed.join() === "ad-view-new" && nw.shown.join() === "ad-pages-new", `${kind}: New member form: its own page only, its own button highlighted, no tab highlighted`);
  const b = await page.evaluate(() => {
    const p = document.querySelector("#ad-pages-new .ad-form-page"), t = p.innerText, probe = document.getElementById("ad-probe").offsetHeight, body = p.querySelector(".ad-form-body");
    return { sheets: document.querySelectorAll("#ad-pages-new .ad-form-page").length, cur: p.querySelectorAll(".ad-f-cur").length, write: p.querySelectorAll(".ad-f-write").length, title: t.includes("புதிய உறுப்பினர் படிவம்"), latin: (() => { const c = p.cloneNode(true); c.querySelectorAll(".ad-f-cur").forEach((e) => e.remove()); return (c.textContent.replace(/Roll No\./g, "").match(/[A-Za-z]+/g) || []).join(" "); })(),
      tick: t.includes("வீட்டு முகவரியே") && !t.includes("Same as Home Address"), fits: Math.round(body.scrollHeight * (parseFloat(body.style.zoom) || 1)) <= probe, zoom: body.style.zoom || "1", red: !!p.querySelector(".ad-none") };
  });
  ok(b.sheets === 1 && b.cur === 0 && b.write === 23 && b.title, `${kind}: ONE blank sheet, no "current" column, 23 boxes to write in`);
  ok(b.latin === "", `${kind}: the blank new member form is Tamil only too (found: "${b.latin}")`);
  ok(b.tick && b.fits && b.zoom === "1" && !b.red, `${kind}: "Same as Home Address" tick box, fits the sheet without shrinking`);

  await page.click("#ad-view-post"); await page.waitForTimeout(200);
  const post = await viewState(page);
  ok(post.view === "post" && post.shown.join() === "ad-pages-post" && post.pressed.join() === "ad-view-post", `${kind}: Post Address view still works`);
  const opt = await page.evaluate(() => getComputedStyle(document.getElementById("ad-options")).display);
  await page.click("#ad-view-form"); await page.waitForTimeout(200);
  const opt2 = await page.evaluate(() => getComputedStyle(document.getElementById("ad-options")).display);
  ok(opt !== "none" && opt2 === "none", `${kind}: the Options menu belongs to the Post Address view only`);
  await page.click("#ad-view-cards"); await page.waitForTimeout(200);
  const cards = await page.evaluate(() => ({ n: document.querySelectorAll("#ad-pages-cards .ad-card").length, shown: [...document.querySelectorAll(".ad-pages")].filter((e) => !e.hidden).map((e) => e.id).join() }));
  ok(cards.n === 5 && cards.shown === "ad-pages-cards", `${kind}: Directory view still works (${cards.n} cards)`);

  // Print: only the view on screen, one A4 page per sheet
  await page.click("#ad-view-form"); await page.waitForTimeout(200);
  await page.evaluate(() => document.body.classList.add("ad-printing"));
  await page.emulateMedia({ media: "print" });
  const pr = await page.evaluate(() => ({ visible: [...document.querySelectorAll(".ad-pages")].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.id).join(), sheetH: [...document.querySelectorAll("#ad-pages-form .ad-page")].map((p) => Math.round(p.getBoundingClientRect().height)).join(), breaks: [...document.querySelectorAll("#ad-pages-form .ad-page")].every((p) => getComputedStyle(p).breakAfter === "page" || p.matches(":last-child")) }));
  ok(pr.visible === "ad-pages-form" && pr.breaks, `${kind}: the print shows ONLY the Correction forms, a page break after every sheet`);
  await page.emulateMedia({ media: "screen" });
  if (kind === "computer") { await page.evaluate(() => document.body.classList.remove("ad-printing")); await page.click("#ad-view-form"); await page.waitForTimeout(200); for (const i of [0, 1, 2]) await page.locator("#ad-pages-form .ad-page").nth(i).screenshot({ path: `/tmp/adf-sheet${i}.png` }); await page.click("#ad-view-new"); await page.waitForTimeout(200); await page.locator("#ad-pages-new .ad-page").screenshot({ path: "/tmp/adf-new.png" }); }
  if (kind === "phone") { await page.click("#ad-view-form"); await page.waitForTimeout(200); await page.screenshot({ path: "/tmp/adf-phone.png" }); }
  await page.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
