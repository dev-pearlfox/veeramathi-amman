// The country-code dropdown of the Members page: the small "+91" button in front of each mobile number (members.js draws it, see
// ccButtonHtml) opens a list of every country code with a search box. Picking one sets the button and fires `cc-change` on it; the
// page decides what to save (members.js). Only works in edit mode (body.master-locked is the locked page) and never on a disabled button.
// Data and the stored form of a number: country-codes.js. Styles: country-picker.css.

const ccButtonHtml = (dial, ariaAttr = "") =>
  `<button type="button" class="cc-btn" data-cc="${dial}" ${ariaAttr} aria-haspopup="listbox" title="${ccTitle(dial)}">${dial || "+"}</button>`;
const ccTitle = (dial) => (dial ? `Country code: ${dialName(dial)} (${dial}). Click to change.` : "Unknown country code. Click to choose.");

function setCcButton(button, dial) {
  button.dataset.cc = dial;
  button.textContent = dial || "+";
  button.title = ccTitle(dial);
}

const ccPop = document.createElement("div");
ccPop.className = "cc-pop";
ccPop.hidden = true;
ccPop.setAttribute("role", "dialog");
ccPop.setAttribute("aria-label", "Country code");
ccPop.innerHTML = `<input type="text" class="cc-search" placeholder="Search country or code" aria-label="Search country or code" autocomplete="off" />
  <ul class="cc-list" role="listbox"></ul><p class="cc-none" hidden>No country found.</p>`;
document.body.appendChild(ccPop);

const ccSearch = ccPop.querySelector(".cc-search"), ccList = ccPop.querySelector(".cc-list"), ccNone = ccPop.querySelector(".cc-none");
let ccAnchor = null, ccActive = null;

// One list item per country, built once; searching only hides and shows them.
ccList.innerHTML = COUNTRY_CODES.map(([name, dial], i) =>
  `<li role="option" data-dial="${dial}" data-search="${name.toLowerCase()} ${dial}" data-i="${i}"><span>${name}</span><b>${dial}</b></li>`).join("");
const ccItems = [...ccList.children];
const ccVisible = () => ccItems.filter((li) => !li.hidden);

function ccSetActive(li) {
  ccActive?.classList.remove("active");
  ccActive = li;
  li?.classList.add("active");
  li?.scrollIntoView({ block: "nearest" });
}

function ccFilter() {
  const q = ccSearch.value.trim().toLowerCase().replace(/^\+/, "");
  ccItems.forEach((li) => { li.hidden = !!q && !li.dataset.search.includes(q); });
  ccNone.hidden = ccVisible().length > 0;
  ccSetActive(ccVisible()[0] ?? null);
}

function openCountryPicker(button) {
  ccAnchor = button;
  ccSearch.value = "";
  ccFilter();
  ccPop.hidden = false;
  button.setAttribute("aria-expanded", "true");
  const box = button.getBoundingClientRect(), popHeight = ccPop.offsetHeight, below = innerHeight - box.bottom;
  ccPop.style.left = `${Math.max(8, Math.min(box.left, innerWidth - ccPop.offsetWidth - 8))}px`;
  ccPop.style.top = `${below >= popHeight + 8 || box.top < popHeight ? box.bottom + 4 : box.top - popHeight - 4}px`;   // under the button, above it when there is no room
  const current = ccItems.find((li) => li.dataset.dial === button.dataset.cc);   // the first country with the code now in use (India for +91)
  ccSetActive(current ?? ccVisible()[0]);
  ccSearch.focus();
}

function closeCountryPicker(giveFocusBack = true) {
  if (ccPop.hidden) return;
  ccPop.hidden = true;
  ccAnchor?.setAttribute("aria-expanded", "false");
  if (giveFocusBack) ccAnchor?.focus({ preventScroll: true });
  ccAnchor = null;
}

function pickCountry(li) {
  const button = ccAnchor;
  closeCountryPicker(false);
  if (!button || !li) return;
  const changed = button.dataset.cc !== li.dataset.dial;
  setCcButton(button, li.dataset.dial);
  button.focus({ preventScroll: true });   // first, so the page's own `cc-change` handler can move the cursor on (to the number box)
  if (changed) button.dispatchEvent(new CustomEvent("cc-change", { bubbles: true }));
}

document.addEventListener("click", (e) => {
  const button = e.target.closest?.(".cc-btn");
  if (!button || button.disabled || document.body.classList.contains("master-locked")) return;
  if (!ccPop.hidden && ccAnchor === button) closeCountryPicker(); else openCountryPicker(button);
});
ccList.addEventListener("click", (e) => pickCountry(e.target.closest("li")));
ccList.addEventListener("mousemove", (e) => { const li = e.target.closest("li"); if (li && li !== ccActive) ccSetActive(li); });
ccSearch.addEventListener("input", ccFilter);
ccSearch.addEventListener("keydown", (e) => {
  const list = ccVisible(), at = list.indexOf(ccActive);
  if (e.key === "ArrowDown") ccSetActive(list[Math.min(at + 1, list.length - 1)]);
  else if (e.key === "ArrowUp") ccSetActive(list[Math.max(at - 1, 0)]);
  else if (e.key === "Enter") pickCountry(ccActive);
  else if (e.key === "Escape") { closeCountryPicker(); e.stopPropagation(); }
  else if (e.key === "Tab") closeCountryPicker(false);
  else return;
  if (e.key !== "Tab") e.preventDefault();
});
document.addEventListener("mousedown", (e) => { if (!ccPop.hidden && !ccPop.contains(e.target) && !e.target.closest(".cc-btn")) closeCountryPicker(false); });
window.addEventListener("resize", () => closeCountryPicker(false));
document.addEventListener("scroll", (e) => { if (!ccPop.hidden && !ccPop.contains(e.target)) closeCountryPicker(false); }, true);
