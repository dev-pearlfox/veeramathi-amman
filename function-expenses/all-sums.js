// The All tab's footer: the SUM of every money column, in the red bar at the bottom of the screen, lined up under its own column
// (தலைக்கட்டு வரி, each payment tab). It slides sideways with the table, so a sum always stays under the column it belongs to; the word மொத்தம்
// sits under the மொபைல் எண் column and slides with it; a second row under them holds the Grand Total (all the sums added). Money shows with a ₹. (S.No, Roll No., Ab., பெயர்) at the left. Like the old one-number strip, the sums ignore the filters:
// whatever the filters hide still counts. Drawn by all-view.js (updateAllTotal), which runs after every tick and every redraw; all-payments.js
// calls it after a payment is stored. Loaded after all-payments.js. Styles: all-view.css (#all-sums).

// The head tax collected so far, live: a person on screen counts by their tick box (it changes at once), one that is hidden by what was saved.
function headTaxCollected() {
  const onScreen = new Map([...document.querySelectorAll("#income-body tr[data-person]")].map((tr) => [tr.dataset.person, tr.querySelector(".f-santha-check").checked]));
  const paidSaved = new Set(ledgerEntries.filter((e) => e.santha_checked).map((e) => e.person_id));
  return peopleOfThisFunction().filter((p) => (onScreen.has(p.id) ? onScreen.get(p.id) : paidSaved.has(p.id))).length * currentSanthaAmount();
}

// column key -> its sum; a column with no money (S.No, names, phone, note) has none.
function allColumnSums(columns) {
  const sums = new Map();
  for (const [key] of columns) {
    if (key === "santha") sums.set(key, headTaxCollected());
    else if (key.startsWith(PAY_COL_PREFIX)) sums.set(key, peopleOfThisFunction().reduce((sum, p) => sum + paymentTotal(p, key.slice(PAY_COL_PREFIX.length)), 0));
  }
  return sums;
}

const phoneSums = window.matchMedia("(max-width: 600px)");   // the same query as the phone block in all-view.css
phoneSums.addEventListener("change", () => { if (incomeView === ALL_VIEW) updateAllTotal(); });   // a rotated phone / resized window pins different columns


function renderAllSums(columns) {
  const sums = allColumnSums(columns);
  document.getElementById("all-grand-total").textContent = formatRupees([...sums.values()].reduce((a, b) => a + b, 0));   // everything collected: head tax + every payment column
  const pinnedCount = columns[2][0] === "absent" ? 4 : 3;   // the columns up to and including the name (all-view.css, .all-pin4)
  // Desktop pins all of them; on a phone only the name is pinned (all-view.css), and the ones before it scroll away. Their width goes into the track as an
  // empty lead, so every sum still lines up with its column: the pin box is then just the name's width, and the sums slide under its right edge.
  const lead = phoneSums.matches ? columns.slice(0, pinnedCount - 1) : [];
  const widthOf = (list) => list.reduce((a, c) => a + c[2], 0);
  document.getElementById("all-sums-pin").style.width = `${widthOf(columns.slice(lead.length, pinnedCount))}px`;
  document.getElementById("all-sums-track").innerHTML = (lead.length ? `<span class="all-sum" style="width:${widthOf(lead)}px"></span>` : "") + columns.slice(pinnedCount).map(([key, , px]) =>
    `<span class="all-sum" style="width:${px}px">${sums.has(key) ? `<span class="totals-value">${formatRupees(sums.get(key))}</span>` : key === "mobile" ? `<span class="totals-value all-sums-word">மொத்தம்</span>` : ""}</span>`).join("");
  placeAllSums();
  requestAnimationFrame(placeAllSums);   // once the table has been laid out in its new place
}

// Line the sums box up with the table's frame, and move the sums with the table's sideways scroll (the part right of the pinned columns).
function placeAllSums() {
  const wrap = document.getElementById("income-tbody-wrap"), box = document.getElementById("all-sums");
  if (!wrap || incomeView !== ALL_VIEW) return;
  const frame = wrap.getBoundingClientRect(), strip = document.getElementById("totals-track").getBoundingClientRect();
  box.style.left = `${frame.left + wrap.clientLeft - strip.left}px`;
  box.style.width = `${wrap.clientWidth}px`;
  document.documentElement.style.setProperty("--income-max", wrap.scrollWidth - wrap.clientWidth);   // sums-follow.css: how far the sums travel
  moveAllSums();
}
// Moving the sums with the scroll. Where the browser can tie them to the scroll position itself (sums-follow.css) nothing is done here; elsewhere this runs on every
// scroll event and does ONLY this one cheap write (no measuring, no sizing: that is placeAllSums, which runs when the size changes).
const SUMS_FOLLOW_BY_CSS = CSS.supports("animation-timeline: scroll()") && CSS.supports("timeline-scope: --income-x");   // the same two features as the @supports in sums-follow.css
function moveAllSums() {
  if (SUMS_FOLLOW_BY_CSS) return;
  const wrap = document.getElementById("income-tbody-wrap");
  document.getElementById("all-sums-track").style.transform = `translateX(${-wrap.scrollLeft}px)`;
}
// The frame is not at its place the moment the tab opens (it is hidden, then slides in): measure again when its size changes and when the slide has ended.
const allSumsWrap = document.getElementById("income-tbody-wrap");
allSumsWrap.addEventListener("scroll", moveAllSums, { passive: true });
window.addEventListener("resize", placeAllSums);
const allSumsResize = new ResizeObserver(placeAllSums);
allSumsResize.observe(allSumsWrap);
allSumsResize.observe(allSumsWrap.querySelector("table"));   // another tab's columns make the table wider or narrower: the sums' travel changes with it
document.getElementById("income-card").addEventListener("animationend", placeAllSums);
document.getElementById("income-card").addEventListener("transitionend", placeAllSums);
