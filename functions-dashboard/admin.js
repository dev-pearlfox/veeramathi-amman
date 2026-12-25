// Section 3: Admin. Add a function (with its two fixed prices: தலைக்கட்டு வரி and முடி காணிக்கை), change a function's fixed சந்தா price, change the Dashboard / Accounts passwords, sign out.

// Rows whose சந்தா amount was just saved show a "Saved" label for 5 seconds. Kept here (not on the button) because
// refreshAll() redraws the whole list after a save, which would wipe anything added to the old button.
const SAVED_LABEL_MS = 5000;
const recentlySaved = new Set();   // "cell class|function id"
const savedLabelHtml = '<span class="saved-label" role="status">\u2713 Saved</span>';
const SANTHA_CELL = "santha-amount-cell", MUDI_CELL = "mudi-amount-cell";   // the two price cells of a row

// The prices of a function are fixed while it is locked (data.js: completed after 15 January of its year, or marked by the admin, and not unlocked):
// the box and Save are gone and the amount is only shown. A 2027 function during 2026 is not completed, so its prices can still be changed.
const pricesLocked = isFunctionLockedNow;
const lockedPriceHtml = (amount) => `<span class="price-locked" title="Fixed: this function is completed and locked (Completed functions card)">${amount === "" ? "-" : amount}</span>`;

function markSaved(functionId, cellClass = SANTHA_CELL) {
  const key = cellClass + "|" + functionId, selector = `#functions-list tr[data-function="${functionId}"] .${cellClass}`;
  recentlySaved.add(key);
  const cell = document.querySelector(selector);
  if (cell && !cell.querySelector(".saved-label")) cell.insertAdjacentHTML("beforeend", savedLabelHtml);
  setTimeout(() => {
    recentlySaved.delete(key);
    document.querySelector(selector + " .saved-label")?.remove();
  }, SAVED_LABEL_MS);
}

// The முடி காணிக்கை price of each function. It is read HERE, on its own, and not in data.js's column list: until
// supabase/migrate-mudi-kanikai.sql is run in Supabase the column does not exist, and a missing column in the shared
// list would break the whole Dashboard. Without the column the box is shown disabled, with a hint.
let mudiAmounts = {};          // function id -> amount
let mudiColumnMissing = false;
let mudiLoading = false;
async function loadMudiAmounts() {
  mudiLoading = true;
  const { data, error } = await client.from("functions").select("id,mudi_kanikai_amount");
  mudiLoading = false;
  mudiColumnMissing = !!error;
  if (!error) data.forEach((row) => { mudiAmounts[row.id] = Number(row.mudi_kanikai_amount ?? 0); });
  // Redraw with the answer, but never while someone is typing in the list: a redraw would wipe what they typed.
  if (!document.activeElement?.matches?.("#functions-list input")) renderFunctionsList();
}

function mudiCellHtml(f) {
  if (pricesLocked(f)) return `<td class="${MUDI_CELL}">${lockedPriceHtml(f.id in mudiAmounts ? mudiAmounts[f.id] : "", f)}</td>`;
  const known = f.id in mudiAmounts, off = mudiColumnMissing || !known;
  const hint = mudiColumnMissing ? ' title="Run supabase/migrate-mudi-kanikai.sql in Supabase first"' : "";
  return `<td class="${MUDI_CELL}">
          <input type="text" inputmode="numeric" class="mudi-amount-input" value="${known ? mudiAmounts[f.id] : ""}" ${off ? "disabled" : ""}${hint} aria-label="முடி காணிக்கை amount for ${escapeHtml(functionLabel(f))}" />
          <button type="button" class="secondary mudi-amount-save" ${off ? "disabled" : ""}${hint}>Save</button>
          ${recentlySaved.has(MUDI_CELL + "|" + f.id) ? savedLabelHtml : ""}
        </td>`;
}

function renderAdmin() {
  renderInvitationCard();   // invitation.js
  renderFundAdmin();        // funds.js
  renderCompleted();        // completed.js
  showLogHistory();         // log-history.js
  renderFunctionsList();
}

function renderFunctionsList() {
  // A function that was just added is not in the loaded prices yet: fetch again (once; a failure sets mudiColumnMissing).
  if (!mudiColumnMissing && !mudiLoading && functionsList.some((f) => !(f.id in mudiAmounts))) loadMudiAmounts();
  $("functions-list").innerHTML = functionsList
    .slice()
    .sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))   // oldest function first
    .map(
      (f) => `<tr data-function="${f.id}">
        <td>${escapeHtml(f.name)}</td>
        <td>${f.year}</td>
        <td class="${SANTHA_CELL}">${pricesLocked(f) ? lockedPriceHtml(Number(f.santha_amount ?? 0), f) : `
          <input type="text" inputmode="numeric" class="santha-amount-input" value="${Number(f.santha_amount ?? 0)}" aria-label="தலைக்கட்டு வரி amount for ${escapeHtml(functionLabel(f))}" />
          <button type="button" class="secondary santha-amount-save">Save</button>
          ${recentlySaved.has(SANTHA_CELL + "|" + f.id) ? savedLabelHtml : ""}`}
        </td>
        ${mudiCellHtml(f)}
      </tr>`
    )
    .join("");
}

// ---------- Add function ----------

// Clicking the year box suggests this year and next (left empty, not pre-filled, so both suggestions show).
const thisYear = new Date().getFullYear();
$("function-year-options").innerHTML = [thisYear, thisYear + 1].map((y) => `<option value="${y}"></option>`).join("");

// Clicking the name box suggests the usual functions (FUNCTION_NAMES, function-rules.js); a new name can still be typed.
$("function-name-options").innerHTML = FUNCTION_NAMES.map((n) => `<option value="${escapeHtml(n)}"></option>`).join("");

$("function-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = e.submitter || $("function-form").querySelector('button[type="submit"]');
  const name = $("function-name").value.trim();
  const year = parseInt($("function-year").value, 10);
  const santhaAmount = Number($("function-santha-amount").value) || 0;
  const mudiAmount = Number($("function-mudi-amount").value) || 0;
  if (!name || !year) return;
  // The same function can only exist once per year (the database enforces it too: schema.sql).
  const sameName = (f) => f.name.trim().toLowerCase() === name.toLowerCase();
  if (functionsList.some((f) => f.year === year && sameName(f))) {
    setStatus("function-status", `"${name}" already exists for ${year}.`, true);
    return;
  }
  // Last look before it is saved: the popup repeats everything that was entered (confirm-dialog.js). Edit goes back to the form as it was.
  // The popup also lists the tabs the function will start with (new-function-tabs.js): the clerk can remove some and add new ones before saving.
  const tabs = createTabsPicker(await hiddenKindsColumnExists());
  const copy = await expenseLinesToCopy(name, year);   // copy-expense-lines.js: last year's செலவு lines, copied by themselves
  const copyRows = copy.names.length ? [["செலவு lines copied from", `${copy.from.year} (${copy.names.length} lines, no amounts)`]] : [];
  const confirmed = await askDialog({
    title: "Add this function?",
    message: "Check the details and tabs. Only the prices can be changed later.",
    extra: tabs.mount,
    rows: [["Function name", name], ["Year", year], ["தலைக்கட்டு வரி Amount (fixed price)", money(santhaAmount)], ["முடி காணிக்கை Amount (fixed price)", money(mudiAmount)], ...copyRows],
    okText: "Confirm and add", cancelText: "Edit",
  });
  if (!confirmed) return;
  submitBtn.disabled = true;
  setStatus("function-status", "Adding...", false);
  try {
    const newFunction = { name, year, santha_amount: santhaAmount, mudi_kanikai_amount: mudiAmount };
    if (tabs.closedKeys().length) newFunction[HIDDEN_KINDS_COLUMN] = tabs.closedKeys();   // the standard tabs removed in the popup
    const { data: created, error } = await client.from("functions").insert(newFunction).select("id").single();
    if (error) {
      // 23505 = unique violation: someone else added it a moment ago and our list was stale.
      const message = error.code === "23505" ? `"${name}" already exists for ${year}.` : "Error: " + error.message;
      setStatus("function-status", message, true);
      return;
    }
    // The tabs typed in the popup are Fund Collections of the new function (funds.js does the same for one).
    const titles = tabs.customTitles();
    const { error: tabsError } = titles.length
      ? await client.from("fund_collections").insert(titles.map((title) => ({ function_id: created.id, title })))
      : { error: null };
    const { error: copyError } = await copyExpenseLines(created.id, copy.names);
    $("function-form").reset();
    const problems = [
      tabsError && `the new tabs could not be created (${tabsError.message}). Add them under Fund Collections on this Admin tab`,
      (copyError || copy.error) && `last year's செலவு lines could not be copied (${(copyError || copy.error).message}). Type them on the Accounts page`,
    ].filter(Boolean);
    setStatus("function-status", problems.length ? `Added, but ${problems.join("; and ")}.` : copy.names.length ? `Added. ${copy.names.length} செலவு lines copied from ${copy.from.year}.` : "Added.", problems.length > 0);
    await refreshAll();   // app.js
  } finally {
    submitBtn.disabled = false;
  }
});

// ---------- Change a function's சந்தா price ----------
// Updates the fixed price, then cascades the new amount to every entry already checked "paid" for that function,
// so stored totals stay consistent with what the Accounts page now shows.

// Whole rupees only in every price box (the two in the "add a function" form and each row's box).
["function-santha-amount", "function-mudi-amount"].forEach((id) => $(id).addEventListener("input", (e) => filterWholeNumber(e.target)));
$("functions-list").addEventListener("input", (e) => {
  if (e.target.matches(".santha-amount-input, .mudi-amount-input")) filterWholeNumber(e.target);
});

// Saving a price. A price that is CHANGING is asked about first (the popup shows old and new, and for the head tax says that every paid entry is recalculated, because
// that change rewrites them). A price that is not changing saves without a question: pressing Save again is how a half-failed save is retried (see saveSanthaAmount).
async function askToChangePrice(tr, isMudi, oldAmount, newAmount) {
  const f = functionsList.find((x) => x.id === tr.dataset.function);
  const label = isMudi ? "முடி காணிக்கை" : "தலைக்கட்டு வரி";
  return askDialog({
    title: "இந்த விலையை மாற்றவா? (Change this price?)",
    message: isMudi
      ? "முடி காணிக்கை-க்கு இனி இந்த விலை பயன்படுத்தப்படும். (The new price is used from now on.)"
      : "ஏற்கனவே செலுத்திய எல்லா பதிவுகளும் புதிய தொகைக்கு மாறும். (Every entry already paid is recalculated to the new price.)",
    rows: [["Function", f ? functionLabel(f) : ""], [label, `${money(oldAmount)} → ${money(newAmount)}`]].filter(([, value]) => value),
    okText: "மாற்று (Change)",
    cancelText: "வேண்டாம் (No)",
    danger: true,   // focus starts on "No", so a held-down Enter can never confirm a price by accident
  });
}

let priceSaving = false;   // one price save at a time (Enter held down, a double click)
async function savePriceOfRow(tr, isMudi, { onlyIfChanged = false } = {}) {
  if (priceSaving) return;
  const functionId = tr.dataset.function;
  const input = tr.querySelector(isMudi ? ".mudi-amount-input" : ".santha-amount-input");
  const btn = tr.querySelector(isMudi ? ".mudi-amount-save" : ".santha-amount-save");
  const newAmount = Number(input.value) || 0;
  const f = functionsList.find((x) => x.id === functionId);
  const oldAmount = isMudi ? Number(mudiAmounts[functionId] ?? 0) : Number(f?.santha_amount ?? 0);
  if (onlyIfChanged && newAmount === oldAmount) return;   // Enter on a price that was not touched: nothing to finish (the Save button still re-saves it)
  priceSaving = true;
  try {
    if (newAmount !== oldAmount && !(await askToChangePrice(tr, isMudi, oldAmount, newAmount))) {
      input.value = oldAmount;   // "No": the box goes back to the saved price
      return;
    }
    // Immediate reaction: the button greys out and says "Saving..." until the whole save (and list refresh) is done.
    btn.disabled = true;
    btn.textContent = "Saving...";
    try {
      await (isMudi ? saveMudiAmount : saveSanthaAmount)(functionId, newAmount);
    } finally {
      btn.disabled = false;
      btn.textContent = "Save";   // (the list is usually redrawn by then; this covers the error paths)
    }
  } finally {
    priceSaving = false;
  }
}

$("functions-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".santha-amount-save, .mudi-amount-save");
  if (btn) savePriceOfRow(btn.closest("tr"), btn.classList.contains("mudi-amount-save"));
});

// Enter in a price box finishes it: the same as pressing that row's Save.
$("functions-list").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.repeat || e.isComposing || !e.target.matches(".santha-amount-input, .mudi-amount-input")) return;
  e.preventDefault();
  savePriceOfRow(e.target.closest("tr"), e.target.classList.contains("mudi-amount-input"), { onlyIfChanged: true });
});

// The முடி காணிக்கை price is just stored: nothing reads it yet, so unlike the head tax there are no paid entries to recalculate.
async function saveMudiAmount(functionId, newAmount) {
  const { error } = await client.from("functions").update({ mudi_kanikai_amount: newAmount }).eq("id", functionId);
  if (error) {
    setStatus("function-status", "Error updating முடி காணிக்கை amount: " + error.message, true);
    return;
  }
  mudiAmounts[functionId] = newAmount;
  setStatus("function-status", `முடி காணிக்கை amount updated to ${newAmount}.`, false);
  renderFunctionsList();
  markSaved(functionId, MUDI_CELL);
}

async function saveSanthaAmount(functionId, newAmount) {
  const { error: fnError } = await client.from("functions").update({ santha_amount: newAmount }).eq("id", functionId);
  if (fnError) {
    setStatus("function-status", "Error updating amount: " + fnError.message, true);
    return;
  }

  // Every already-paid row of this function gets the new amount in ONE request (a ledger row's total is just its head
  // tax). .select("id") makes the answer list the rows it changed, so the count below is the real one.
  const { data: updatedRows, error: rowsError } = await client
    .from("ledger_entries")
    .update({ santha: newAmount, total: newAmount })
    .eq("function_id", functionId)
    .eq("santha_checked", true)
    .select("id");
  if (rowsError) {
    await refreshAll();   // the function's new amount IS saved: show it, not the old one
    setStatus("function-status", "Amount saved, but the paid entries were NOT recalculated (" + rowsError.message + "). Press Save again to retry.", true);
    return;
  }

  setStatus("function-status", `தலைக்கட்டு வரி amount updated to ${newAmount} (${updatedRows.length} existing entries recalculated).`, false);
  await refreshAll();
  markSaved(functionId);   // after the redraw, so the label lands on the new row
}

// ---------- Change passwords ----------
// There are TWO logins: the Dashboard's and the Accounts page's. Each gets its own clearly named card, built from
// this one list so the two can never drift apart (cards show in list order: Accounts on the left, Dashboard on the right). Changing either one needs that login's CURRENT password.
const PASSWORD_CARDS = [
  { key: "acc", name: "Accounts", email: ACCOUNTS_EMAIL, title: "Change Accounts page password",
    about: "Signs you in to the Accounts page (members, வரவு, செலவு). You need the current Accounts password to change it." },
  { key: "dash", name: "Dashboard", email: DASHBOARD_EMAIL, title: "Change Dashboard password",
    about: "Signs you in to this Dashboard (Overview, Individual, Compare, Admin). The Accounts page has its own password." },
];

// Verifies the current password and sets the new one for `email`, using a throwaway client that keeps nothing in
// storage. That way the Dashboard's own session is untouched, and "local" sign-out only forgets the throwaway
// session instead of signing the user out everywhere (the default would kick people off the Accounts page).
async function changePasswordFor(email, oldPassword, newPassword) {
  const temp = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "veeramathi-password-change" },
  });
  const { error: verifyError } = await temp.auth.signInWithPassword({ email, password: oldPassword });
  if (verifyError) return { wrongCurrent: true };
  const { error } = await temp.auth.updateUser({ password: newPassword });
  await temp.auth.signOut({ scope: "local" });
  return { error };
}

$("password-cards").innerHTML = PASSWORD_CARDS.map((c) => `
  <div class="card">
    <h2>${c.title}</h2>
    <p class="note pw-about">${c.about}</p>
    <form id="pw-${c.key}-form">
      <label>Current ${c.name} password
        <input type="password" id="pw-${c.key}-old" required autocomplete="current-password" />
      </label>
      <label>New ${c.name} password
        <input type="password" id="pw-${c.key}-new" required minlength="${PW_MIN}" maxlength="${PW_MAX}" autocomplete="new-password" />
        <small class="pw-hint">Use ${PW_MIN} to ${PW_MAX} characters, with letters and digits.</small>
      </label>
      <label>Confirm new ${c.name} password
        <input type="password" id="pw-${c.key}-confirm" required minlength="${PW_MIN}" maxlength="${PW_MAX}" autocomplete="new-password" />
      </label>
      <button type="submit">${c.title}</button>
      <p class="status" id="pw-${c.key}-status" role="status" aria-live="polite"></p>
    </form>
  </div>`).join("");

PASSWORD_CARDS.forEach((c) => {
  const status = (message, isError) => setStatus(`pw-${c.key}-status`, message, isError);
  $(`pw-${c.key}-form`).addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = e.submitter || $(`pw-${c.key}-form`).querySelector('button[type="submit"]');
    const newPassword = $(`pw-${c.key}-new`).value;
    // PW_MIN and PW_MAX come from password-toggle.js (the box stops at PW_MAX). Supabase needs at least PW_MIN, with letters and digits.
    // This check gives a clear message for a pasted or scripted value.
    if (newPassword.length < PW_MIN || newPassword.length > PW_MAX || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      status(`The new password must be ${PW_MIN} to ${PW_MAX} characters, with letters and digits.`, true);
      return;
    }
    if (newPassword !== $(`pw-${c.key}-confirm`).value) {
      status("The two new passwords do not match.", true);
      return;
    }
    submitBtn.disabled = true;
    status("Updating...", false);
    try {
      const result = await changePasswordFor(c.email, $(`pw-${c.key}-old`).value, newPassword);
      if (result.wrongCurrent) status(`Current ${c.name} password is incorrect.`, true);
      else if (result.error) status("Error: " + result.error.message, true);
      else {
        status(`${c.name} password updated. Use the new one the next time you sign in to the ${c.name === "Accounts" ? "Accounts page" : "Dashboard"}.`, false);
        $(`pw-${c.key}-form`).reset();
      }
    } finally {
      submitBtn.disabled = false;
    }
  });
});

// The sign-out button in the bottom banner.
$("banner-signout-btn").addEventListener("click", async () => {
  await client.auth.signOut();
  location.reload();
});
