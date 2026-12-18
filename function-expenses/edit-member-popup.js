// The Edit popup (owner request 26 Dec). The pen button in the last column of the தலைக்கட்டு sheet and of the Overview (sheet-note.js) opens the SAME form
// as the add-member popup (add-member-popup.js), in "edit" mode: the person's own பெயர், English Name, Home Address, Postal Address, two mobile numbers and
// பிறந்த தேதி, plus the குறிப்பு (note) of THIS function. Nothing is written until Save, so a stray tap or Cancel changes nothing.
//   - The person's boxes are saved to the people table (the same for every function), only what changed, with the same checks as the Members page.
//   - The note is the row's hidden .f-paid (ledger_entries.paid, as before): set it, then scheduleSave (app.js). A locked function's note is shown, not editable;
//     the person's boxes still are (the people list is not a function's money, like the add popup).
//   - The Postal Address popup (member-address.js) works on the form's draft (newMemberDraft) and so waits for Save too.
// Loaded after add-member-popup.js. Needs people, renderSheet, renderAllView, incomeView (app.js, all-view.js), functionLocked (function-lock.js).

let emPersonId = null;   // who the open Edit popup is for
let emOpener = null;     // the pen that was pressed: the cursor goes back to it

const emPerson = () => people.find((p) => p.id === emPersonId);
// A person's row in the table that is ON SCREEN: the sheet and the Overview can both be drawn at once (the Overview opens first after a login, 27 Dec), and the
// Overview's table comes first in the page, so a plain "first row of that person" could be the hidden one.
const emRowOf = (id) => document.querySelector(`${incomeView === ALL_VIEW ? "#income-body" : "#sheet-body"} tr[data-person="${id}"]`);
const emRow = () => emRowOf(emPersonId);
function emFocusBack() { if (emOpener?.isConnected) emOpener.focus(); }

// A stored number back into its two boxes: the country code button and the digits (spaced for reading, like amShowMobile).
function emFillMobile(ccId, inputId, stored) {
  const cc = amBox(ccId), input = amBox(inputId);
  if (!stored) { setCcButton(cc, DEFAULT_DIAL); input.value = ""; return; }
  const { dial, national } = splitMobile(stored);
  setCcButton(cc, dial);
  input.value = groupNational(dial, national);
}

function openEditMemberPopup(button) {
  const tr = button.closest("tr");
  const person = people.find((p) => p.id === tr.dataset.person);
  if (!person) return;
  if (!amPop) buildAddMemberPop();
  emPersonId = person.id;
  emOpener = button;
  resetAddMemberForm();
  amSetMode("edit");

  amBox("new-m-name").value = person.name ?? "";
  amBox("new-m-name-en").value = person.name_en ?? "";
  amBox("new-m-place").value = person.place ?? "";
  amBox("new-m-dob").value = person.dob ?? "";
  emFillMobile("new-m-cc", "new-m-mobile", person.mobile);
  emFillMobile("new-m-cc2", "new-m-mobile2", person.mobile2);
  newMemberDraft.postal_address = person.postal_address ?? null;   // member-address.js: the Postal Address popup edits this and waits for Save
  amBox("new-m-postal-btn").classList.toggle("address-complete", isAddressComplete(person.postal_address));
  amPop.querySelector(".postal-town").value = addrPlaceText(person.postal_address);

  const note = amBox("am-note"), locked = functionLocked();
  note.value = tr.querySelector(".f-paid").value;
  note.readOnly = locked;
  amPop.querySelector(".am-lock-hint").hidden = !locked;

  amBox("am-title").textContent = `Edit: ${displayName(person)}`;
  amBox("am-sno").textContent = person.member_no ?? "-";
  amBox("am-roll").textContent = rollText(person) || "-";
  amPop.classList.remove("hidden");
  document.body.classList.add("am-open");
  amBox("new-m-name").focus({ preventScroll: true });
}

// What changed, as the people-table columns. Empty is NULL for the same columns the Members page nulls (members.js commitCellNow).
function emChanges(person, typed) {
  const next = {
    name: typed.name || null, name_en: typed.nameEn, place: amBox("new-m-place").value.trim(),
    mobile: typed.mobile, mobile2: typed.mobile2 || null, dob: amBox("new-m-dob").value || null, postal_address: newMemberDraft.postal_address,
  };
  const sameValue = (key) => {
    if (key === "mobile" || key === "mobile2") return fullMobile(DEFAULT_DIAL, person[key]) === (next[key] ?? "");   // an old "+91..." equals the plain digits
    if (key === "postal_address") return JSON.stringify(person[key] ?? null) === JSON.stringify(next[key]);
    return (person[key] ?? "") === (next[key] ?? "");
  };
  return Object.fromEntries(Object.entries(next).filter(([key]) => !sameValue(key)));
}

async function saveEditedMember() {
  if (amSaving) return;
  const person = emPerson();
  if (!person) { closeAddMemberPopup(); return; }
  const typed = amTyped();
  const problem = amProblem(typed, person);
  if (problem) { amError(problem.message); amBox(problem.field).focus(); return; }

  amSaving = true;
  amPop.classList.add("saving");
  const changes = emChanges(person, typed);
  let error = null;
  if (Object.keys(changes).length) ({ error } = await trackedSave(client.from("people").update(changes).eq("id", person.id)));   // shared.js
  amSaving = false;
  amPop.classList.remove("saving");
  if (error) { amError(personSaveError(error)); return; }   // the popup stays open: nothing is lost
  Object.assign(person, changes);
  people.sort(compareMembers);

  const tr = emRow(), box = amBox("am-note");
  const noteChanged = tr && !box.readOnly && box.value.trim() !== tr.querySelector(".f-paid").value;
  if (noteChanged) {
    tr.querySelector(".f-paid").value = box.value.trim();
    await scheduleSave(person.id, tr, true);   // app.js: waits, so the redrawn row already has the saved note (ledgerEntries)
  }
  closeAddMemberPopup();
  if (incomeView === ALL_VIEW) renderAllView(); else renderSheet();   // the row is drawn again with the new values
  const fresh = emRowOf(person.id);
  if (fresh) { blinkRow(fresh, "ok"); emOpener = fresh.querySelector(".note-btn"); emFocusBack(); }   // shared.js
  amToast(Object.keys(changes).length || noteChanged ? `Saved ${displayName(person)}.` : "Nothing was changed.");
}
