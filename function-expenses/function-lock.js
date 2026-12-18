// A completed function is LOCKED (Dashboard > Admin > Completed functions). A function is completed by itself once 15 January of its
// year has passed, or when the admin marks it (functions.completed); it starts locked, and once the admin has touched the lock
// functions.locked decides. The same rule is in functions-dashboard/data.js and in the database (function_is_locked): two sites, no
// shared bundle. While the picked function is locked, the Accounts page only shows it: every box, tick, select and button of the member sheet, of every வரவு tab
// (the All tab and the fund tabs included) and of செலவு is switched off, and "+ புதிய வரி" is off too. Looking is still allowed:
// the receipt icon opens the receipt, the pen opens the Edit popup, where the note is shown without being editable (edit-member-popup.js), the tabs and the filters work.
// The database refuses the writes anyway (functions-dashboard/supabase/migrate-function-lock.sql): this file is the polite front.
// It adds no save logic and changes none: it only switches controls off after the tables are drawn (they are drawn again on every
// save or pick of a function, so a MutationObserver re-applies it). Controls it switched off are marked data-fn-lock, so on an unlocked
// function only those are switched on again (a receipt icon that is off for its own reason stays off).
// Loaded after tab-manage.js (functionById), before app.js.

const FN_LOCK_ZONES = "#sheet-body, #income-body, #income-foot";
const FN_LOCK_CONTROLS = "input:not([type=hidden]), select, textarea, button";
const FN_LOCK_STAY_ON = ".receipt-btn, .note-btn";   // looking is not changing
const FN_LOCK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const LOCK_MONTH = 0, LOCK_DAY = 15;   // 15 January (month 0)
const functionLocked = (functionId = selectedFunctionId, now = new Date()) => {
  const f = functionById(functionId);
  if (!f) return false;
  return f.completed ? !!f.locked : now > new Date(f.year, LOCK_MONTH, LOCK_DAY, 23, 59, 59);
};

// Completed is not the same as locked: the admin can unlock a completed function to fix it. Completed = marked by the admin, or 15 January of its year has passed.
const functionCompleted = (functionId = selectedFunctionId, now = new Date()) => {
  const f = functionById(functionId);
  return !!f && (!!f.completed || now > new Date(f.year, LOCK_MONTH, LOCK_DAY, 23, 59, 59));
};

function applyFunctionLock() {
  const locked = functionLocked();
  document.body.classList.toggle("fn-locked", locked);
  document.body.classList.toggle("fn-completed", functionCompleted());   // function-lock.css hides the row delete cross on it, locked or not
  const controls = document.querySelectorAll(FN_LOCK_ZONES.split(", ").map((zone) => `${zone} :is(${FN_LOCK_CONTROLS})`).join(", ") + ", #income-add");
  controls.forEach((el) => {
    if (locked && !el.disabled && !el.matches(FN_LOCK_STAY_ON)) { el.disabled = true; el.dataset.fnLock = "1"; }
    else if (!locked && el.dataset.fnLock) { el.disabled = false; delete el.dataset.fnLock; }
  });
  // The word "Locked" after the function name in the title (inside its text span, so the title's layout is untouched).
  const text = document.querySelector("#sheet-title .sheet-title-inner > span");
  const badge = text?.querySelector(".fn-lock-badge");
  if (text && locked && !badge) text.insertAdjacentHTML("beforeend", `<span class="fn-lock-badge" title="Completed and locked: it can only be looked at. The admin unlocks it on the Dashboard, Admin tab.">${FN_LOCK_ICON}Locked</span>`);
  else if (badge && !locked) badge.remove();
}

const fnLockObserver = new MutationObserver(applyFunctionLock);
["sheet-body", "income-body", "income-foot", "sheet-title"].forEach((id) => fnLockObserver.observe(document.getElementById(id), { childList: true, subtree: true }));

// The receipt box (receipt.js) opens on a locked function so the receipt can be LOOKED at, printed or sent. Its receipt-number field would
// write into the sheet or income row, so on a locked function it is read-only: shown, never typed in. The box is built the first time it
// is needed, so these two listeners sit on the document instead of the box.
document.addEventListener("focusin", (e) => {
  if (e.target.id === "receipt-no") e.target.readOnly = functionLocked();   // set again on every focus, so an unlocked function is typed in as before
});
document.addEventListener("beforeinput", (e) => {
  if (e.target.id === "receipt-no" && functionLocked()) e.preventDefault();   // typing, paste, cut and drop
}, true);
