// Roll No. is the source of truth: it is what links a payment line to a person on the Overview tab (all-payments.js). The Roll No. box is hidden on
// the donation tabs, so a line typed without picking the person from the list (name-suggest.js) is saved with no roll number and nobody can see it
// on the Overview. Such a line (a name, mobile or amount, and an empty roll box) gets a red "No roll no. - Link" button at the right end of the
// பெயர் box (roll-warning.css). The button opens a small search (name, English name or mobile, the same people as name-suggest.js); picking a person
// writes ONLY the roll number into the line. The typed name, mobile and amount stay as they are. Nothing is blocked: a line saves as usual.
// It reads the DOM (the roll box is in every row, shown or hidden), so it needs no state and no layout change.
const ROLL_WARN_FIELDS = ["name", "nameEn", "phone", "amount"];
const ROLL_LINK_HINT = "No roll number: the Overview tab cannot show this payment. Click Link and pick the person.";
// Tabs where a line is often a lump sum under one common name, not a person (owner, 23 Dec 2026: the head collected the பௌர்ணமி / முடி காணிக்கை money
// under one name): no red button there, a line without a Roll No. is normal.
const ROLL_LINK_OFF_KINDS = ["pournami"];
const rollBoxOf = (tr) => tr.querySelector('.f-income[data-field="roll"]');
const rowHasPayment = (tr) => ROLL_WARN_FIELDS.some((f) => (tr.querySelector(`.f-income[data-field="${f}"]`)?.value ?? "").trim() !== "");

function markRollWarnings() {
  const linkOff = ROLL_LINK_OFF_KINDS.includes(incomeView);   // income.js: the key of the tab on screen
  document.querySelectorAll("#income-body tr[data-id]").forEach((tr) => {
    const roll = rollBoxOf(tr);   // a kind without a Roll No. (expenses) has no box: never marked
    const missing = !linkOff && !!roll && roll.value.trim() === "" && rowHasPayment(tr);
    tr.classList.toggle("no-roll", missing);
    const cell = tr.querySelector(".ic-name"), button = cell?.querySelector(".roll-link-btn");
    if (missing && !button) cell?.insertAdjacentHTML("beforeend", `<button type="button" class="roll-link-btn" title="${ROLL_LINK_HINT}">No roll no. &middot; Link</button>`);
    if (!missing && button) button.remove();
  });
}

// ---------- the picker ----------
let rollLinkBox = null, rollLinkRow = null, rollLinkItems = [], rollLinkActive = -1;

function buildRollLinkBox() {
  rollLinkBox = document.createElement("div");
  rollLinkBox.id = "roll-link";
  rollLinkBox.className = "roll-link hidden";
  rollLinkBox.setAttribute("role", "dialog");
  rollLinkBox.setAttribute("aria-label", "Link this payment to a person");
  rollLinkBox.innerHTML = `<input type="search" class="roll-link-search" placeholder="Name or mobile" aria-label="Search the person" autocomplete="off" />
    <ul class="roll-link-list" role="listbox"></ul>`;
  document.body.appendChild(rollLinkBox);
  const search = rollLinkBox.querySelector(".roll-link-search");
  search.addEventListener("input", () => showRollLinkResults(search.value));
  search.addEventListener("keydown", onRollLinkKey);
  rollLinkBox.querySelector(".roll-link-list").addEventListener("mousedown", (e) => {
    e.preventDefault();
    const li = e.target.closest("li[data-i]");
    if (li) pickRollLink(rollLinkItems[Number(li.dataset.i)]);
  });
}

const isNumberText = (t) => /^[\d\s+]+$/.test(t.trim());

function showRollLinkResults(text) {
  const t = text.trim();
  rollLinkItems = t ? findSuggestions(t, isNumberText(t) ? "phone" : "name") : [];   // name-suggest.js: the same ranking and limit
  const list = rollLinkBox.querySelector(".roll-link-list");
  list.innerHTML = rollLinkItems.length ? rollLinkItems.map((p, i) => {
    const meta = [rollText(p), p.mobile, p.place].filter(Boolean).join(" · ");   // the Roll No. is shown here, so the right person is picked
    return `<li role="option" data-i="${i}"><span class="ns-names"><b>${escapeHtml(p.name || p.name_en || "")}</b>${p.name && p.name_en ? `<span>${escapeHtml(p.name_en)}</span>` : ""}</span>${meta ? `<small>${escapeHtml(meta)}</small>` : ""}</li>`;
  }).join("") : `<li class="roll-link-empty">${t ? "Nobody found" : "Type a name, or 3 digits of the mobile"}</li>`;
  setRollLinkActive(rollLinkItems.length ? 0 : -1);
  placeRollLinkBox();
}

function setRollLinkActive(i) {
  rollLinkActive = i;
  [...rollLinkBox.querySelectorAll("li[data-i]")].forEach((li, n) => li.classList.toggle("active", n === i));
}

function placeRollLinkBox() {
  const anchor = rollLinkRow?.querySelector(".ic-name");
  if (!anchor || !document.contains(anchor)) return closeRollLink();
  const r = anchor.getBoundingClientRect(), viewH = window.visualViewport?.height ?? window.innerHeight;
  const width = Math.min(Math.max(r.width, 300), window.innerWidth - 8);
  rollLinkBox.style.width = `${width}px`;
  rollLinkBox.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - width - 4))}px`;
  const h = rollLinkBox.offsetHeight, above = viewH - r.bottom < h + 12 && r.top > viewH - r.bottom;   // no room under the row: open above it
  rollLinkBox.style.top = `${above ? Math.max(4, r.top - h - 4) : r.bottom + 4}px`;
}

function openRollLink(tr) {
  if (!rollLinkBox) buildRollLinkBox();
  rollLinkRow = tr;
  const phone = (tr.querySelector('.f-income[data-field="phone"]')?.value ?? "").replace(/\D/g, "");
  const search = rollLinkBox.querySelector(".roll-link-search");
  search.value = phone.length >= 10 ? phone.slice(-10) : "";   // a typed mobile number is the strongest clue: try it first
  rollLinkBox.classList.remove("hidden");
  showRollLinkResults(search.value);
  search.focus();
}

function closeRollLink(refocus = false) {
  if (!rollLinkBox || rollLinkBox.classList.contains("hidden")) return;
  rollLinkBox.classList.add("hidden");
  if (refocus) rollLinkRow?.querySelector('.f-income[data-field="name"]')?.focus();
  rollLinkRow = null; rollLinkItems = [];
}

function pickRollLink(person) {
  const tr = rollLinkRow, box = tr && rollBoxOf(tr);
  if (!person || !box) return closeRollLink();
  box.value = rollText(person);   // shared.js: 1001 ... or D3
  box.dispatchEvent(new Event("input", { bubbles: true }));   // income.js stores it in the row and saves it; the red button goes away
  closeRollLink(true);
}

function onRollLinkKey(e) {
  const last = rollLinkItems.length - 1;
  if (e.key === "ArrowDown") { e.preventDefault(); setRollLinkActive(rollLinkActive >= last ? 0 : rollLinkActive + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); setRollLinkActive(rollLinkActive <= 0 ? last : rollLinkActive - 1); }
  else if (e.key === "Enter" && rollLinkActive >= 0) { e.preventDefault(); pickRollLink(rollLinkItems[rollLinkActive]); }
  else if (e.key === "Escape") { e.preventDefault(); closeRollLink(true); }
}

const rollWarnBody = document.getElementById("income-body");
["input", "change"].forEach((type) => rollWarnBody.addEventListener(type, markRollWarnings));
rollWarnBody.addEventListener("click", (e) => {
  const button = e.target.closest(".roll-link-btn");
  if (button) openRollLink(button.closest("tr"));
});
new MutationObserver(() => { markRollWarnings(); closeRollLink(); }).observe(rollWarnBody, { childList: true });   // a tab was drawn or a row added or removed
document.addEventListener("pointerdown", (e) => { if (rollLinkBox && !rollLinkBox.contains(e.target) && !e.target.closest(".roll-link-btn")) closeRollLink(); }, true);
window.addEventListener("scroll", () => { if (rollLinkRow) placeRollLinkBox(); }, true);
window.addEventListener("resize", () => { if (rollLinkRow) placeRollLinkBox(); });
markRollWarnings();
