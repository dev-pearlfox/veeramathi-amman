// "Ab." (absent): a box on every தலைக்கட்டு person of the Ledger Sheet and of the All tab. On both it sits right after S.No (owner, 30 Dec; the Ledger Sheet had it after the receipt number before). Ticked = this person is not
// available for THIS function (they come to the next ones), so they do not give the head tax: their head-tax box is switched off, and they are left out of
// the sheet's Collected / Need numbers, the தலைக்கட்டு - N count and the Dashboard's unpaid list (absentIdsOf, ../function-rules.js).
// It is stored per person and per function on the ledger row (ledger_entries.absent, functions-dashboard/supabase/migrate-absent.sql), saved by the same
// saveRow() as the head tax. A person who has ALREADY paid the head tax has the box faded and switched off. Donors have no box (they never owe the tax).
// Until the SQL has been run the boxes are shown faded and switched off, and saveRow() does not send the column (it would fail every save).
// Loaded after function-lock.js (functionLocked), before all-view.js / app.js. Styles: absent.css.

const ABSENT_COLUMN = "absent";

let absentSupported = false;   // set by absentColumnExists(); false until the database has the column
let absentQuestion = null;   // the one question, kept while it is under way: a second caller waits for it instead of asking again (early-reads.js asks first)
function absentColumnExists() {
  absentQuestion ??= client.from("ledger_entries").select(ABSENT_COLUMN).limit(1).then(({ error }) => { absentSupported = !error; return absentSupported; });
  return absentQuestion;
}

// The people of this function that are ticked absent.
const absentIds = () => absentIdsOf(ledgerEntries);

// Why the box is off, as the words of its tooltip ("" = it can be ticked).
function absentOffReason(e) {
  if (!absentSupported) return "Not available yet: the database needs the absent column (migrate-absent.sql)";
  if (e.santha_checked) return "Already paid the head tax";
  return "";
}

// The class that makes a ticked row look struck out; the row templates of app.js and all-view.js add it, syncAbsentRow keeps it right after a click.
const absentRowClass = (e) => (e.absent ? " row-absent" : "");

// The cell: a round-cornered box and a red tick that is drawn when it is ticked (absent.css). `e` is this person's ledger row for the function.
function absentCellHtml(e, who) {
  const reason = absentOffReason(e);
  return `<td class="absent-cell"><label class="absent-box${reason ? " off" : ""}" title="${escapeHtml(reason || "Absent for this function")}">
    <input type="checkbox" class="f-absent-check" ${ariaLabelAttr("Ab.", who)} ${e.absent ? "checked" : ""} ${reason ? "disabled" : ""} />
    <svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7"/></svg></label></td>`;
}

// Put the two boxes of a row in step: absent switches the head-tax box off, a paid head tax switches the absent box off. The controls that the
// function lock switched off (data-fn-lock) are left to it, and on a locked function nothing is switched on.
function syncAbsentRow(tr) {
  const absent = tr?.querySelector(".f-absent-check"), santha = tr?.querySelector(".f-santha-check");
  if (!absent) return;
  const locked = functionLocked();
  const reason = absentOffReason({ santha_checked: !!santha?.checked });
  tr.classList.toggle("row-absent", absent.checked);   // the whole row fades and is struck out (absent.css)
  if (!absent.dataset.fnLock) absent.disabled = !!reason || locked;
  absent.closest(".absent-box").classList.toggle("off", !!reason);
  absent.closest(".absent-box").title = reason || "Absent for this function";
  if (santha && !santha.dataset.fnLock) {
    if (absent.checked) { santha.disabled = true; santha.dataset.absentOff = "1"; }
    else if (santha.dataset.absentOff) { santha.disabled = locked; delete santha.dataset.absentOff; }
  }
}

// How many தலைக்கட்டு people this function counts: all of them but the absent ones. The button of the title shows it (app.js), and the Collected /
// Need numbers multiply by it.
const absentCountable = (rows) => rows.filter(({ e }) => !e.absent).length;
const headCount = () => peopleForCurrentFunction().filter((p) => isThalaikattu(p) && !absentIds().has(p.id)).length;
function refreshHeadCount() {   // only the number: the title is not drawn again (HEART_LOGIC: the title block)
  const button = document.getElementById("toggle-members-btn");
  if (button) button.textContent = `தலைக்கட்டு - ${headCount()}`;
  syncTabsMenuLabel();   // tabs-menu.js: the phone's dropdown button may be showing this very name
}

// A box was ticked or unticked (the sheet and the All tab share this). The tick is drawn at once; if the save fails the box goes back.
async function absentTicked(checkbox) {
  const tr = checkbox.closest("tr"), box = checkbox.closest(".absent-box");
  syncAbsentRow(tr);
  box.classList.remove("pop");
  tr.classList.remove("absent-pop");
  if (checkbox.checked) { void box.offsetWidth; box.classList.add("pop"); tr.classList.add("absent-pop"); }   // the reflow lets the animations start again on a second tick
  const saved = await scheduleSave(tr.dataset.person, tr, true);
  if (!saved) {
    const row = tr.isConnected ? tr : document.querySelector(`tr[data-person="${tr.dataset.person}"]`);
    const again = row?.querySelector(".f-absent-check");
    if (again) { again.checked = !again.checked; syncAbsentRow(row); }
  }
  refreshHeadCount();
}

["sheet-body", "income-body"].forEach((id) => document.getElementById(id).addEventListener("change", (e) => {
  if (e.target.classList.contains("f-absent-check")) absentTicked(e.target);
}));
// The tick is the longer of the two animations (absent.css): when it has finished the box is a plain ticked box again.
document.addEventListener("animationend", (e) => {
  if (e.animationName === "absent-draw") e.target.closest(".absent-box")?.classList.remove("pop");
  if (e.animationName === "absent-row-out") e.target.closest("tr")?.classList.remove("absent-pop");   // the fade + strike ran once; the row keeps its static look
});
