// Admin > Completed functions. A function sits in this card, with a lock icon at its right end, once 15 January of its year has
// passed (it is completed by itself), or when the admin marks it completed early. The rule is in data.js (isFunctionCompleted,
// isFunctionLockedNow). Locked (the start state) = nothing of that function can be changed: not its prices or fund tabs here, not a
// single row on the Accounts page (function-expenses/function-lock.js), and the database refuses it too (supabase/migrate-function-lock.sql).
// Unlocking asks first; locking again does not. Both write functions.completed = true plus the new functions.locked, so an unlock
// stays an unlock. Those two columns come from that SQL file: until it is run the list still shows, the lock icons are off and the form is off.

const lockSvg = (open) => `<svg class="lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="${open ? "M8 11V7a4 4 0 0 1 7.5-2" : "M8 11V7a4 4 0 0 1 8 0v4"}"/></svg>`;
const completedColumnsReady = () => functionsList.length === 0 || "locked" in functionsList[0];
const newestFirst = (a, b) => b.year - a.year || a.name.localeCompare(b.name);

function renderCompleted() {
  const ready = completedColumnsReady();
  const select = $("completed-function"), keep = select.value;
  const open = functionsList.filter((f) => !isFunctionCompleted(f)).sort(newestFirst);
  select.innerHTML = open.map((f) => `<option value="${f.id}">${escapeHtml(functionLabel(f))}</option>`).join("");
  if (open.some((f) => f.id === keep)) select.value = keep;
  select.disabled = $("completed-submit").disabled = !ready || !open.length;
  $("completed-setup").classList.toggle("hidden", ready);

  const done = functionsList.filter((f) => isFunctionCompleted(f)).sort(newestFirst);
  $("completed-list").innerHTML = done.length
    ? done.map((f) => { const locked = isFunctionLockedNow(f); return `<li data-function="${f.id}">
        <span class="completed-name">${escapeHtml(functionLabel(f))}</span>
        <button type="button" class="lock-btn ${locked ? "is-locked" : "is-open"}" aria-pressed="${locked}" ${ready ? "" : "disabled"}
          title="${ready ? (locked ? "Locked: nothing can be changed. Press to unlock" : "Unlocked: it can be changed. Press to lock") : "Run migrate-function-lock.sql in Supabase to use the lock"}"
          aria-label="${locked ? "Unlock" : "Lock"} ${escapeHtml(functionLabel(f))}">${lockSvg(!locked)}</button>
      </li>`; }).join("")
    : `<li class="empty">No completed functions yet.</li>`;
}

async function saveLockState(functionId, changes) {
  const { error } = await client.from("functions").update(changes).eq("id", functionId);
  if (error) { setStatus("completed-status", "Error: " + error.message, true); return false; }
  await refreshAll();   // app.js
  return true;
}

$("completed-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = functionsList.find((x) => x.id === $("completed-function").value);
  if (!f) return;
  const confirmed = await askDialog({
    title: "Mark this function as completed?",
    message: "It will be locked: nothing of it can be changed until you unlock it.",
    rows: [["Function", functionLabel(f)]],
    okText: "Mark completed and lock", cancelText: "No",
  });
  if (!confirmed) return;
  setStatus("completed-status", "Saving...", false);
  if (await saveLockState(f.id, { completed: true, locked: true })) setStatus("completed-status", `${functionLabel(f)} is completed and locked.`, false);
});

$("completed-list").addEventListener("click", async (e) => {
  const button = e.target.closest(".lock-btn");
  const f = button && functionsList.find((x) => x.id === button.closest("li").dataset.function);
  if (!f) return;
  const wasLocked = isFunctionLockedNow(f);
  if (wasLocked) {
    const unlock = await askDialog({
      title: "Unlock this function?",
      message: "Its data and prices can be changed again, here and on the Accounts page.",
      rows: [["Function", functionLabel(f)]],
      okText: "Unlock", cancelText: "No", danger: true,
    });
    if (!unlock) return;
  }
  button.disabled = true;
  setStatus("completed-status", "Saving...", false);
  if (await saveLockState(f.id, { completed: true, locked: !wasLocked })) setStatus("completed-status", `${functionLabel(f)} is ${wasLocked ? "unlocked" : "locked"}.`, false);
});
