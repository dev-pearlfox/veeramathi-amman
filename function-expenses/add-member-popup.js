// The add-member popup of the Accounts page (owner request 25 Dec). The + button (add-member-fab.js) offers தலைக்கட்டு and Donors; picking one opens this
// form on the same page instead of going to the Members page. It has the boxes of the Members add row: பெயர், English Name, Home Address, Postal Address (each with
// an icon that opens the address form of member-address.js, which this page now loads too), Mobile with a country code, Another Mobile, பிறந்த தேதி. S.No. and Roll No. are shown, not typed.
// It follows the same rules as members.js addNewMember (a name is needed, no repeated name, a valid mobile) and saves through the same insertPersonRaceSafe
// (shared.js), so the numbers cannot clash. A தலைக்கட்டு person goes to the end of the LAST family table; a donor has no table.
// Works while a function is locked or completed: the people list is not a function's money.
// After saving: the popup closes, the page shows the person on the Overview (or stays on the தலைக்கட்டு sheet) and the row blinks green.
// The SAME form is also the Edit popup (owner request 26 Dec, edit-member-popup.js): amMode "edit" shows the person's own values and a note box, and Save
// updates the person instead of adding one. One form, two modes, so a change to a box is made once.
//
// Plain <div>s, NOT <header>/<footer>: style.css gives every <header> the orange gradient banner (the title went orange on orange).
// A plain fixed overlay, NOT a <dialog>: a modal dialog sits in the browser's top layer, above the Postal Address and country-code popups
// (z-index 1000 and 1200), and they would open behind the form. This overlay is z-index 900.

const AM_TYPES = {
  thalaikattu: { title: "புதிய தலைக்கட்டு உறுப்பினர்", label: "தலைக்கட்டு" },
  others: { title: "புதிய Donor", label: "Donors" },
};
const AM_NAME_MISSING = "A member needs a name: type the பெயர் or the English Name.";
const AM_TOAST_MS = 6000;

let amPop = null, amGroup = "thalaikattu", amMode = "add", amSaving = false, amToastTimer = 0;   // amMode: "add" or "edit"
const amBox = (id) => document.getElementById(id);

// ---------- The form ----------

// One labelled row; `control` is the HTML of the box (or the button and box) on the right.
const amField = (id, label, control, extraClass = "") =>
  `<div class="am-field ${extraClass}"><label for="${id}">${label}</label><div class="am-ctl">${control}</div></div>`;
const amMobileBox = (ccId, id, label) =>
  `<button type="button" id="${ccId}" class="cc-btn" data-cc="${DEFAULT_DIAL}" aria-label="${label}: country code" aria-haspopup="listbox" title="${ccTitle(DEFAULT_DIAL)}">${DEFAULT_DIAL}</button>` +
  `<input type="text" id="${id}" inputmode="numeric" autocomplete="off" />`;

function buildAddMemberPop() {
  amPop = document.createElement("div");
  amPop.id = "add-member-pop";
  amPop.className = "am-overlay hidden";
  amPop.setAttribute("role", "dialog");
  amPop.setAttribute("aria-modal", "true");
  amPop.setAttribute("aria-labelledby", "am-title");
  amPop.innerHTML = `<form class="am-card" novalidate autocomplete="off">
    <div class="am-head"><h2 id="am-title"></h2><button type="button" class="am-x" aria-label="Close">&times;</button></div>
    <p class="am-numbers">S.No. <b id="am-sno"></b> &middot; Roll No. <b id="am-roll"></b> <span class="am-hint">(the final numbers are given when saved)</span></p>
    <div class="am-body">
      ${amField("new-m-name", "பெயர்", `<input type="text" id="new-m-name" placeholder="புதிய பெயரை உள்ளிடவும்..." autocomplete="off" />`)}
      ${amField("new-m-name-en", "English Name", `<input type="text" id="new-m-name-en" autocomplete="off" />`)}
      ${amField("new-m-place", "Home Address", `<button type="button" id="new-m-home-btn" class="addr-btn" data-addr="address" title="Home Address" aria-label="Home Address">${HOME_ICON_SVG}</button><input type="text" id="new-m-place" autocomplete="off" />`)}
      ${amField("new-m-postal-btn", "Postal Address", `<button type="button" id="new-m-postal-btn" class="addr-btn" data-addr="postal_address" title="Postal Address" aria-label="Postal Address">${POST_ICON_SVG}</button><input type="text" class="postal-town" tabindex="-1" readonly placeholder="Postal Address" aria-label="Postal Address town" />`)}
      ${amField("new-m-mobile", "Mobile Number", amMobileBox("new-m-cc", "new-m-mobile", "Mobile Number"))}
      ${amField("new-m-mobile2", "Another Mobile Number", amMobileBox("new-m-cc2", "new-m-mobile2", "Another Mobile Number"))}
      ${amField("new-m-dob", "பிறந்த தேதி", `<input type="date" id="new-m-dob" min="1900-01-01" />`)}
      ${amField("am-note", "குறிப்பு (Note)", `<div class="am-note-wrap"><textarea id="am-note" rows="2" placeholder="Type a note for this function..."></textarea><span class="am-lock-hint" hidden>This function is locked: the note can be read, not changed.</span></div>`, "am-edit-only")}
    </div>
    <p class="am-error" role="alert"></p>
    <div class="am-actions"><button type="button" class="secondary am-cancel">Cancel</button><button type="submit" class="am-save">Add member</button></div>
  </form>`;
  document.body.appendChild(amPop);

  const form = amPop.querySelector("form");
  form.addEventListener("submit", (e) => { e.preventDefault(); if (amMode === "edit") saveEditedMember(); else saveNewMember(); });   // saveEditedMember: edit-member-popup.js
  amPop.querySelector(".am-x").addEventListener("click", closeAddMemberPopup);
  amPop.querySelector(".am-cancel").addEventListener("click", closeAddMemberPopup);
  amPop.addEventListener("input", (e) => {
    if (e.target.matches("#new-m-mobile, #new-m-mobile2")) filterMobileInput(e.target);   // shared.js: digits and "+" only
    amError("");
  });
  // The spaces in a number are for reading only (like the Members page): plain digits while the box is being edited, the spacing back once it is left.
  amPop.addEventListener("focusin", (e) => { if (e.target.matches("#new-m-mobile, #new-m-mobile2")) e.target.value = e.target.value.replace(/\s+/g, ""); });
  amPop.addEventListener("focusout", (e) => { if (e.target.matches("#new-m-mobile, #new-m-mobile2")) amShowMobile(e.target); });
  amPop.addEventListener("click", (e) => {
    const postal = e.target.closest(".addr-btn") ?? (e.target.matches(".postal-town") ? e.target.closest(".am-ctl").querySelector(".addr-btn") : null);   // the envelope, or the town box beside it
    if (postal) openAddressPopup(postal);
  });   // member-address.js
  amPop.addEventListener("cc-change", (e) => e.target.closest(".am-ctl").querySelector("input").focus());   // country-picker.js: the cursor goes on to the number
  window.addrStatusHook = (message, isError) => { if (amPop && !amPop.classList.contains("hidden")) amError(message, !isError); };   // member-address.js: "Postal address kept..."
  // Escape closes the form, but not while the Postal Address or country-code popup is open: that Escape belongs to it (capture phase = before them).
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || amPop.classList.contains("hidden")) return;
    if (!addrPop.classList.contains("hidden") || !ccPop.hidden) return;
    closeAddMemberPopup();
  }, true);
}

function amError(message, isNote = false) {
  const line = amPop.querySelector(".am-error");
  line.textContent = message;
  line.classList.toggle("note", isNote);
}

// A typed number shows as 98765 43210 once the box is left, like the Members page; the code button keeps its own country.
function amShowMobile(input) {
  const stored = fullMobile(input.closest(".am-ctl").querySelector(".cc-btn").dataset.cc, input.value);
  if (!stored) { input.value = ""; return; }
  const { dial, national } = splitMobile(stored);
  setCcButton(input.closest(".am-ctl").querySelector(".cc-btn"), dial);
  input.value = groupNational(dial, national);
}

// ---------- Numbers and the table ----------

// The LAST family table (owner, 25 Dec: a new தலைக்கட்டு person always goes to the end of it). With nobody in a table yet, table 1.
const amLastFamily = () => people.filter(isThalaikattu).reduce((m, p) => Math.max(m, p.family_group || 0), 0) || 1;

// What the next person will probably get. Only a preview: insertPersonRaceSafe decides on the real numbers when it saves.
function amNextNumbers(group) {
  return group === "others"
    ? { sno: computeNextMemberNo(people, "others", null), roll: DONOR_PREFIX + computeNextDonorNo(people) }
    : { sno: computeNextMemberNo(people, "thalaikattu", amLastFamily()), roll: computeNextRollNumber(people) };
}

// ---------- Open and close ----------

function resetAddMemberForm() {
  amPop.querySelectorAll("input, textarea").forEach((input) => { input.value = ""; });
  ["new-m-cc", "new-m-cc2"].forEach((id) => setCcButton(amBox(id), DEFAULT_DIAL));   // country-picker.js
  newMemberDraft.address = null;   // member-address.js: the draft the Home and Postal Address popups edit
  newMemberDraft.postal_address = null;
  amPop.querySelectorAll(".addr-btn").forEach((button) => button.classList.remove("address-complete"));
  amError("");
}

// One place that makes the form an Add form or an Edit form: the CSS shows the note box only in edit mode (data-mode), and the button says what it does.
function amSetMode(mode) {
  amMode = mode;
  amPop.dataset.mode = mode;
  amPop.querySelector(".am-save").textContent = mode === "edit" ? "Save" : "Add member";
}

function openAddMemberPopup(group) {
  if (!Object.hasOwn(AM_TYPES, group)) return;
  if (!amPop) buildAddMemberPop();
  amGroup = group;
  resetAddMemberForm();
  amSetMode("add");
  const { sno, roll } = amNextNumbers(group);
  amBox("am-title").textContent = AM_TYPES[group].title;
  amBox("am-sno").textContent = sno;
  amBox("am-roll").textContent = roll;
  amPop.dataset.group = group;
  amPop.classList.remove("hidden");
  document.body.classList.add("am-open");
  amBox("new-m-name").focus({ preventScroll: true });
}

function closeAddMemberPopup() {
  if (!amPop || amPop.classList.contains("hidden")) return;
  closeAddressPopup();       // member-address.js
  closeCountryPicker(false); // country-picker.js
  amPop.classList.add("hidden");
  document.body.classList.remove("am-open");
  if (amMode === "edit") emFocusBack();   // edit-member-popup.js: the cursor returns to the pen that was pressed
}

// ---------- Checking and saving ----------

// The first thing wrong with what was typed: { message, field } (field = the box to put the cursor in), or null. The same three rules as members.js addNewMember.
// `person` is given when EDITING: a name or number that was not touched is not checked again (an old number is left alone, like the Members page), and the person is not their own duplicate.
function amProblem({ name, nameEn, mobile, mobile2 }, person = null) {
  if (!name && !nameEn) return { message: AM_NAME_MISSING, field: "new-m-name" };
  const nameTouched = !person || name !== (person.name ?? "") || nameEn !== (person.name_en ?? "");
  const dup = nameTouched ? findNameOwner(people, name, nameEn, person?.id) : null;   // shared.js: the Tamil name, or the English one when there is no Tamil name
  if (dup) {
    const where = AM_TYPES[memberGroupOf(dup)].label;
    return { field: "new-m-name", message: `"${name || nameEn}" already exists in ${where} (${dup.family_group ? `table ${dup.family_group}, ` : ""}S.No. ${dup.member_no ?? "-"}) — find them there instead of re-adding.` };
  }
  const touched = (typed, old) => !person || typed !== fullMobile(DEFAULT_DIAL, old);
  const first = touched(mobile, person?.mobile) ? mobileError(mobile) : null, second = touched(mobile2, person?.mobile2) ? mobileError(mobile2) : null;   // shared.js: null when fine (a blank number is fine)
  if (first) return { message: first, field: "new-m-mobile" };
  if (second) return { message: `Another mobile: ${second}`, field: "new-m-mobile2" };
  return null;
}

// What goes to the people table. தலைக்கட்டு: the last family table and an automatic Roll No.; Others: the list name and NO Roll No. (insertPersonRaceSafe keeps a null).
const amGroupFields = () => (amGroup === "others" ? { member_group: "others", roll_number: null } : { family_group: amLastFamily() });

// What is typed in the boxes (both modes).
const amTyped = () => ({
  name: amBox("new-m-name").value.trim(),
  nameEn: amBox("new-m-name-en").value.trim(),
  mobile: fullMobile(amBox("new-m-cc").dataset.cc, amBox("new-m-mobile").value),   // country-codes.js: India stays the plain 10 digits
  mobile2: fullMobile(amBox("new-m-cc2").dataset.cc, amBox("new-m-mobile2").value),
});

async function saveNewMember() {
  if (amSaving) return;
  const typed = amTyped();
  const problem = amProblem(typed);
  if (problem) { amError(problem.message); amBox(problem.field).focus(); return; }
  const twinQuestion = otherListTwinQuestion(people, { mobile: typed.mobile, mobile2: typed.mobile2, nameEn: typed.nameEn, group: amGroup });   // shared.js: the same mobile or English name in the OTHER list
  if (twinQuestion && !window.confirm(twinQuestion)) { amError("Not added: this person may already be in the other list."); return; }

  amSaving = true;
  amPop.classList.add("saving");
  const { data: person, error } = await insertPersonRaceSafe(client, {
    name: typed.name || null, name_en: typed.nameEn, place: amBox("new-m-place").value.trim(), mobile: typed.mobile, mobile2: typed.mobile2 || null,
    dob: amBox("new-m-dob").value || null, address: newMemberDraft.address, postal_address: newMemberDraft.postal_address, ...amGroupFields(),
  });
  amSaving = false;
  amPop.classList.remove("saving");
  if (error) { amError(personSaveError(error)); return; }   // shared.js: the database's refusal in plain words

  people.push(person);
  people.sort(compareMembers);
  closeAddMemberPopup();
  await showNewMember(person);
}

// ---------- Showing the new person ----------

function amToast(message) {
  let toast = amBox("am-toast");
  if (!toast) { toast = document.createElement("div"); toast.id = "am-toast"; toast.className = "am-toast"; toast.setAttribute("role", "status"); document.body.appendChild(toast); }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(amToastTimer);
  amToastTimer = setTimeout(() => toast.classList.remove("show"), AM_TOAST_MS);
}

// Wait (briefly) for the person's row that a tab switch is about to draw, and for it to STAY: a tab switch draws its table more than
// once in a row (measured: the first row was replaced 15ms later), and a blink on the first one would be thrown away with it.
const amWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const AM_SETTLE_MS = 150;
async function amRowOf(person, tbodyId, maxMs = 2000) {
  const find = () => document.querySelector(`#${tbodyId} tr[data-person="${person.id}"]`);
  for (let waited = 0; waited <= maxMs; waited += AM_SETTLE_MS) {
    const tr = find();
    if (tr) {
      await amWait(AM_SETTLE_MS);
      if (find() === tr) return tr;   // still the same row: the drawing is done
    } else await amWait(AM_SETTLE_MS);
  }
  return find();
}

// The தலைக்கட்டு sheet stays where it is; every other tab goes to the Overview (owner, 25 Dec), where both lists are.
async function showNewMember(person) {
  const members = document.getElementById("toggle-members-btn");
  if (members) members.textContent = `தலைக்கட்டு - ${headCount()}`;   // the tab's count (app.js headCount)
  const onSheet = !incomeView && !sheetCollapsed;
  if (onSheet) renderSheet(); else setIncomeView(ALL_VIEW);

  const numbers = `Roll No. ${rollText(person)}${person.family_group ? `, table ${person.family_group}` : ""}`;
  const tr = await amRowOf(person, onSheet ? "sheet-body" : "income-body");
  if (!tr) {
    const f = functionsList.find((fn) => fn.id === selectedFunctionId);
    const inFunction = peopleOfThisFunction().some((p) => p.id === person.id);
    amToast(`Added ${displayName(person)} (${numbers}). ` + (inFunction
      ? "A filter is hiding the row: clear the filters to see it."
      : `${f ? `The ${f.year} function` : "This function"} is older than this person, so the row is not on its list; it shows in newer functions.`));
    return;
  }
  amToast(`Added ${displayName(person)} (${numbers}).`);
  const wrap = tr.closest('[id$="tbody-wrap"]');   // #sheet-tbody-wrap or #income-tbody-wrap
  if (wrap) wrap.scrollLeft = 0;   // the name is at the left edge: a phone may have been scrolled sideways
  tr.scrollIntoView({ behavior: "smooth", block: "center" });
  blinkRowWhenStill(tr, "ok");   // shared.js: after the scroll has arrived, so a long list does not blink before the row is in sight
}
