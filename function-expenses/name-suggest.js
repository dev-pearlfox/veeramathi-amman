// Name suggestions on the donation tabs (திருப்பணி நன்கொடை, நன்கொடை). While typing in the பெயர், English Name or மொபைல் box, a short list drops
// down with people already in the database (the `people` list app.js loaded: members and donors). Picking one fills the row's
// பெயர், English Name and mobile number (a copy, like the exact-name autofill in income.js), then the cursor moves to the தொகை box.
// One floating list shared by every box: it is not part of the table, so the table's layout (HEART_LOGIC.md 0b) is not touched.
// Keys: Down / Up move, Enter picks the highlighted one (never picks by itself), Escape closes. Loaded after income.js. Styles: name-suggest.css.

const SUGGEST_FIELDS = ["name", "nameEn", "phone"];
const SUGGEST_MIN_DIGITS = 3;   // a mobile search starts at 3 digits: one digit would list half the village
const SUGGEST_MAX = 8;
const SUGGEST_GAP_PX = 4, SUGGEST_EDGE_PX = 8, SUGGEST_MIN_PX = 120;

let suggestBox = null, suggestInput = null, suggestItems = [], suggestActive = -1, suggestFilling = false;

// People whose Tamil or English name (or, in the mobile box, mobile number) contains `text`, capitals and spaces ignored,
// the ones that START with it first.
function findSuggestions(text, field) {
  const isPhone = field === "phone";
  const t = isPhone ? text.replace(/\D/g, "") : text.trim().toLowerCase();
  if (!t || (isPhone && t.length < SUGGEST_MIN_DIGITS)) return [];
  const rank = (p) => {
    const keys = isPhone ? [(p.mobile || "").replace(/\D/g, "")] : [(p.name || "").toLowerCase(), (p.name_en || "").toLowerCase()];
    return keys.some((n) => n.startsWith(t)) ? 0 : keys.some((n) => n.includes(t)) ? 1 : 2;
  };
  return people.map((p) => [rank(p), p]).filter(([r]) => r < 2).sort((a, b) => a[0] - b[0]).slice(0, SUGGEST_MAX).map(([, p]) => p);
}

function buildSuggestBox() {
  suggestBox = document.createElement("ul");
  suggestBox.id = "name-suggest";
  suggestBox.className = "name-suggest hidden";
  suggestBox.setAttribute("role", "listbox");
  document.body.appendChild(suggestBox);
  // mousedown, not click, and no focus change: the typing box keeps focus, so it never blurs (and closes the list) before the pick lands.
  suggestBox.addEventListener("mousedown", (e) => {
    e.preventDefault();
    const li = e.target.closest("li[data-i]");
    if (li) pickSuggestion(suggestItems[Number(li.dataset.i)]);
  });
}

function placeSuggestBox() {
  if (!suggestInput || !document.contains(suggestInput)) return hideSuggestions();
  const r = suggestInput.getBoundingClientRect();
  const viewH = window.visualViewport?.height ?? window.innerHeight;   // the phone keyboard shrinks this
  const width = Math.max(r.width, 300);
  suggestBox.style.width = `${width}px`;
  suggestBox.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - width - 4))}px`;
  suggestBox.style.maxHeight = "";   // measure the list at its natural height first
  const naturalH = suggestBox.offsetHeight;
  const roomBelow = viewH - r.bottom - SUGGEST_GAP_PX - SUGGEST_EDGE_PX, roomAbove = r.top - SUGGEST_GAP_PX - SUGGEST_EDGE_PX;
  const above = roomBelow < naturalH && roomAbove > roomBelow;   // not enough room underneath: open upwards, if that side has more
  const height = Math.min(naturalH, Math.max(above ? roomAbove : roomBelow, SUGGEST_MIN_PX));   // still too tall: shrink, the list scrolls inside
  suggestBox.style.maxHeight = `${height}px`;
  suggestBox.style.top = `${above ? r.top - SUGGEST_GAP_PX - height : r.bottom + SUGGEST_GAP_PX}px`;
}

function setSuggestActive(i) {
  suggestActive = i;
  [...suggestBox.children].forEach((li, n) => li.classList.toggle("active", n === i));
  if (i >= 0) suggestInput.setAttribute("aria-activedescendant", `name-suggest-${i}`);
  else suggestInput.removeAttribute("aria-activedescendant");
}

function showSuggestions(input) {
  suggestItems = findSuggestions(input.value, input.dataset.field);
  if (!suggestItems.length) return hideSuggestions();
  if (!suggestBox) buildSuggestBox();
  suggestInput = input;
  suggestBox.innerHTML = suggestItems.map((p, i) => {
    const meta = [p.mobile, p.place].filter(Boolean).join(" · ");
    return `<li role="option" id="name-suggest-${i}" data-i="${i}">
      <span class="ns-names"><b>${escapeHtml(p.name || p.name_en || "")}</b>${p.name && p.name_en ? `<span>${escapeHtml(p.name_en)}</span>` : ""}</span>
      ${meta ? `<small>${escapeHtml(meta)}</small>` : ""}</li>`;
  }).join("");
  suggestBox.classList.remove("hidden");
  input.setAttribute("aria-controls", "name-suggest");
  input.setAttribute("aria-expanded", "true");
  setSuggestActive(-1);
  placeSuggestBox();
}

function hideSuggestions() {
  if (!suggestBox || suggestBox.classList.contains("hidden")) return;
  suggestBox.classList.add("hidden");
  if (suggestInput) { suggestInput.setAttribute("aria-expanded", "false"); suggestInput.removeAttribute("aria-activedescendant"); }
  suggestInput = null;
  suggestItems = [];
}

// Fills the row from the picked person. Each box gets an "input" event so income.js stores the value and saves the row.
function pickSuggestion(person) {
  const tr = suggestInput.closest("tr");
  const fill = (field, value) => {
    const box = tr.querySelector(`.f-income[data-field="${field}"]`);
    if (!box) return;
    box.value = value;
    box.dispatchEvent(new Event("input", { bubbles: true }));
  };
  suggestFilling = true;   // these input events are ours: they must not reopen the list
  fill("roll", rollText(person));   // shared.js: links the line to this person on the All tab
  fill("name", person.name || "");
  fill("nameEn", person.name_en || "");
  if (person.mobile) fill("phone", formatMobile(person.mobile));   // shared.js: the same grouped look as the Members page
  suggestFilling = false;
  hideSuggestions();
  tr.querySelector('.f-income[data-field="amount"]')?.focus();
}

const incomeBody = document.getElementById("income-body");
const isNameBox = (el) => el?.classList?.contains("f-income") && SUGGEST_FIELDS.includes(el.dataset.field);

incomeBody.addEventListener("input", (e) => { if (isNameBox(e.target) && !suggestFilling) showSuggestions(e.target); });
incomeBody.addEventListener("focusout", (e) => { if (isNameBox(e.target)) hideSuggestions(); });
incomeBody.addEventListener("keydown", (e) => {
  if (!suggestInput || !isNameBox(e.target)) return;
  const last = suggestItems.length - 1;
  if (e.key === "ArrowDown") { e.preventDefault(); setSuggestActive(suggestActive >= last ? 0 : suggestActive + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); setSuggestActive(suggestActive <= 0 ? last : suggestActive - 1); }
  else if (e.key === "Enter" && suggestActive >= 0) { e.preventDefault(); pickSuggestion(suggestItems[suggestActive]); }
  else if (e.key === "Escape") hideSuggestions();
});
// A tab switch redraws the table (the typing box vanishes without a blur): any press outside the list closes it.
document.addEventListener("pointerdown", (e) => { if (suggestBox && !suggestBox.contains(e.target) && e.target !== suggestInput) hideSuggestions(); }, true);
window.addEventListener("scroll", () => { if (suggestInput) placeSuggestBox(); }, true);   // follows the box while the sheet scrolls
window.addEventListener("resize", () => { if (suggestInput) placeSuggestBox(); });
