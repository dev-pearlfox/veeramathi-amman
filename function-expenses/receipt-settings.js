// Receipt numbering. The pill after the செலவு tab (a round gear and "Next 107"; app.js puts it there) asks for the number to start from. The counter is SHARED by every phone and
// computer (the receipt_counter table and its three functions, functions-dashboard/supabase/migrate-receipt-counter.sql: a number is handed out inside the database, so two devices
// can never get the same one). Until that SQL has been run the old per-device counter (this browser only, like a bookmark) is used. After that, ticking a member's தலைக்கட்டு வரி box (app.js) fills the next number into their இரசீது எண்
// when it is still empty. Un-ticking or re-ticking a row that already has a number never uses up another one.
// The money lines of every other வரவு tab work the same way (income.js, all-payments.js): the number is taken when a line's amount first goes
// from nothing to money and its இரசீது எண் is empty. A line that has a number never takes another, and a number cleared by hand stays cleared.
// It also holds the "Receipt folder" row: where receipt pictures are saved (receipt-folder.js). Uses the .receipt-box / .receipt-card look from receipt.css.

const RECEIPT_NEXT_KEY = "veeramathi.nextReceiptNo";   // the per-device counter (used until the shared one is installed)
const RECEIPT_OFF_KEY = "veeramathi.receiptAutoOff";   // shared counter: this device does not number receipts by itself

let counterMode = "unknown";   // "shared" (receipt_counter exists) | "local" (not installed yet: this device's own number) | "unknown" (not asked yet)
let sharedNext = 0;            // the shared counter as last read, for the pill's label; 0 = not known

const receiptAutoOn = () => localStorage.getItem(RECEIPT_OFF_KEY) !== "1";
const localNextReceiptNumber = () => {
  const n = parseInt(localStorage.getItem(RECEIPT_NEXT_KEY), 10);
  return n > 0 ? n : 0;   // 0 = not set up
};
// What the pill shows and the settings box starts with. 0 = no automatic numbers on this device.
const nextReceiptNumber = () => (counterMode === "shared" ? (receiptAutoOn() ? sharedNext : 0) : localNextReceiptNumber());

// "The database has no such table / function (yet)": the SQL was not run, which is not the same as having no signal.
const counterNotInstalled = (error) => ["42P01", "42883", "PGRST202", "PGRST205"].includes(error?.code) || /receipt_counter|receipt_number|schema cache|does not exist/i.test(error?.message ?? "");

const refreshNextLabels = () => document.querySelectorAll(".settings-next").forEach((el) => { el.textContent = nextReceiptLabel(); });

// Reads the shared counter (the pill's label, and which counter is in use). Never throws: no signal just leaves things as they were.
async function loadSharedCounter() {
  try {
    const { data, error } = await client.from("receipt_counter").select("next_no").eq("id", 1).maybeSingle();
    if (error) { if (counterNotInstalled(error)) counterMode = "local"; }
    else if (!data) counterMode = "local";   // the table is there but the migration file never filled it
    else { counterMode = "shared"; sharedNext = Number(data.next_no); }
  } catch { /* no signal: try again next time */ }
  refreshNextLabels();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && counterMode === "shared") loadSharedCounter(); });   // another device may have taken numbers meanwhile

// The pill after the செலவு tab: a round gear and "Next 107"; just the gear and "Off" when this device does not number receipts by itself (turned off or never
// set up; owner request 30 Dec). Only the first moments, before the counter has been read, still say "Next -". The title is redrawn often,
// so app.js asks for the HTML each time and every change below refreshes whatever labels are on screen.
const GEAR_ICON = `<svg class="btn-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff"/><g transform="translate(4.2 4.2) scale(0.65)" fill="none" stroke="#9a3412" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></g></svg>`;
const nextReceiptLabel = () => {
  const n = nextReceiptNumber();
  if (n) return `Next ${n}`;
  return counterMode === "unknown" && receiptAutoOn() ? "Next -" : "Off";   // "Next -" only while we do not know yet, so the pill never flashes "Off" by mistake
};
let counterAsked = false;
const settingsPillHtml = () => {
  if (!counterAsked) { counterAsked = true; loadSharedCounter(); }   // the title is drawn after the sign-in, so this is the first moment the database can be asked
  return `<button type="button" class="members-toggle settings-pill" aria-label="Receipt settings" title="Receipt settings">${GEAR_ICON}<span class="settings-next">${nextReceiptLabel()}</span></button>`;
};

// The one place the PER-DEVICE counter is written (0 = turn off), so the label can never go stale.
function setLocalReceiptNumber(n) {
  if (n > 0) localStorage.setItem(RECEIPT_NEXT_KEY, String(n)); else localStorage.removeItem(RECEIPT_NEXT_KEY);
  refreshNextLabels();
}

// The gear box's Save / Turn off. Shared counter: Save sets it for everybody (and switches this device's numbering on), Turn off only stops THIS device.
async function applyReceiptCounter(n) {
  if (counterMode !== "shared") return setLocalReceiptNumber(n);
  if (n > 0) {
    const { error } = await client.rpc("set_receipt_counter", { n });
    if (error) throw error;
    localStorage.removeItem(RECEIPT_OFF_KEY);
    sharedNext = n;
  } else localStorage.setItem(RECEIPT_OFF_KEY, "1");
  refreshNextLabels();
}

const tellNoCounter = () => setStatus("sheet-status", "Could not reach the receipt counter (no signal?). Type the receipt number in by hand.", true);

// Hands out the next number (as text) and moves the counter on; "" when this device is not numbering, or when the shared counter cannot be reached
// (then the number is NEVER made up: a made-up number could clash with another device's). The shared counter is asked, so this waits for the database.
async function takeReceiptNumber() {
  if (!receiptAutoOn()) return "";
  if (counterMode !== "local") {
    try {
      const { data, error } = await client.rpc("take_receipt_number");
      if (!error && data != null) { counterMode = "shared"; sharedNext = Number(data) + 1; refreshNextLabels(); return String(data); }
      if (!counterNotInstalled(error)) { tellNoCounter(); return ""; }
      counterMode = "local";   // the SQL has not been run: carry on the old way
    } catch { tellNoCounter(); return ""; }
  }
  const n = localNextReceiptNumber();
  if (!n) return "";
  setLocalReceiptNumber(n + 1);
  return String(n);
}

// A number that was taken but whose save failed (or was cancelled) goes back, so the receipts stay in an unbroken run. Only when nobody took the next one meanwhile
// (the database checks that for the shared counter).
function giveBackReceiptNumber(text) {
  const n = parseInt(text, 10);
  if (!(n > 0)) return;
  if (counterMode === "shared") {
    client.rpc("give_back_receipt_number", { n }).then(() => loadSharedCounter(), () => {});
  } else if (localNextReceiptNumber() === n + 1) setLocalReceiptNumber(n);
}

let settingsBox = null;

function buildSettingsBox() {
  settingsBox = document.createElement("div");
  settingsBox.className = "receipt-box hidden";
  // Two separate sections (receipt-settings.css): the NUMBER (Save / Turn off belong to it only) and the PICTURES FOLDER (its button acts at once).
  settingsBox.innerHTML = `
    <form class="receipt-card rs-card" role="dialog" aria-modal="true" aria-labelledby="rs-title">
      <h3 id="rs-title">Receipt settings</h3>
      <section class="rs-section" aria-labelledby="rs-number-title">
        <h4 id="rs-number-title">Receipt numbers</h4>
        <p class="rs-help">Type the number the next receipt should have. After that, each time you tick a member's தலைக்கட்டு வரி box, the next number is filled into their இரசீது எண் (if it is empty).</p>
        <label class="rs-field"><span>தொடக்க இரசீது எண்</span><input type="text" id="rs-start" inputmode="numeric" autocomplete="off" /></label>
        <p class="rs-status" id="rs-status" role="status" aria-live="polite"></p>
        <div class="rs-actions">
          <button type="submit" id="rs-save">Save</button>
          <button type="button" id="rs-off" class="secondary">Turn off numbering</button>
        </div>
        <p class="rs-note"></p>
      </section>
      <section class="rs-section" aria-labelledby="rs-folder-title">
        <h4 id="rs-folder-title">Receipt pictures folder</h4>
        <p class="rs-help" id="rs-folder-label"></p>
        <p class="rs-status" id="rs-folder-status" role="status" aria-live="polite"></p>
        <div class="rs-actions"><button type="button" id="rs-folder" class="secondary">Choose folder</button></div>
      </section>
      <div class="rs-footer"><button type="button" id="rs-close" class="secondary">Close</button></div>
    </form>`;
  document.body.appendChild(settingsBox);

  const field = settingsBox.querySelector("#rs-start");
  const status = settingsBox.querySelector("#rs-status");
  const folderStatus = settingsBox.querySelector("#rs-folder-status");
  const close = () => settingsBox.classList.add("hidden");
  settingsBox.querySelector("#rs-close").addEventListener("click", close);
  settingsBox.addEventListener("mousedown", (e) => { if (e.target === settingsBox) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !settingsBox.classList.contains("hidden")) close(); });
  settingsBox.querySelector("#rs-folder").addEventListener("click", async () => {
    folderStatus.textContent = "";
    try { await chooseReceiptFolder(); } catch (err) { if (err.name !== "AbortError") { folderStatus.textContent = `Could not choose that folder (${err.message}). Try a folder inside Downloads, like Receipts.`; folderStatus.classList.add("error"); } }
    showFolder();
  });
  settingsBox.querySelector("#rs-off").addEventListener("click", async () => { await applyReceiptCounter(0); close(); });
  settingsBox.firstElementChild.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = /^\d+$/.test(field.value.trim()) ? parseInt(field.value, 10) : 0;
    if (!n) {
      status.textContent = "Please type a number, like 101.";
      status.classList.add("error");
      return field.focus();
    }
    try { await applyReceiptCounter(n); } catch (err) {
      status.textContent = `Could not save the number (${err.message}). Check the signal and try again.`;
      status.classList.add("error");
      return;
    }
    close();
  });
}

// The "Receipt pictures folder" section: what is chosen now, or why there is nothing to choose.
async function showFolder() {
  const label = settingsBox.querySelector("#rs-folder-label");
  const button = settingsBox.querySelector("#rs-folder");
  button.parentElement.hidden = !receiptFolderSupported();   // the button's row goes too, so no empty gap is left
  if (!receiptFolderSupported()) {
    label.textContent = "Receipt pictures go to your normal Downloads folder. Saving into a Receipts folder works on a laptop with Chrome or Edge.";
    return;
  }
  const folder = await getReceiptFolder();
  label.textContent = folder ? `Receipt pictures are saved in the "${folder.name}" folder.` : "Pictures go to your normal Downloads. Make a folder named Receipts inside Downloads, then choose it.";
  button.textContent = folder ? "Change folder" : "Choose folder";
}

async function openReceiptSettings() {
  if (!settingsBox) buildSettingsBox();
  if (counterMode !== "local") await loadSharedCounter();   // the number other devices have used meanwhile
  const shared = counterMode === "shared";
  settingsBox.querySelector(".rs-note").textContent = shared
    ? "One counter for every phone and computer that uses this site. Saving a number here changes it for all of them. Turn off only stops this device from numbering."
    : "Saved on this phone / computer only. On another device, set these there too.";
  const current = nextReceiptNumber();
  const status = settingsBox.querySelector("#rs-status");
  status.textContent = current ? `The next receipt will be number ${current}.` : "Not set up yet: receipt numbers are typed by hand.";
  status.classList.remove("error");
  settingsBox.querySelector("#rs-folder-status").textContent = "";
  const field = settingsBox.querySelector("#rs-start");
  field.value = current || "";
  settingsBox.classList.remove("hidden");
  showFolder();
  field.focus();
  field.select();
}

// One listener for the whole page: the pill is redrawn with the title, so a listener on the button itself would be lost.
document.addEventListener("click", (e) => { if (e.target.closest(".settings-pill")) openReceiptSettings(); });
