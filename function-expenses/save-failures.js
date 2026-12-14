// Saves that did not reach the database (Accounts page). Before this, a failed save only left a small red message: the typed amount stayed on
// screen and counted in the totals, so it looked saved. Now every failed save is remembered here until it succeeds:
//   - one banner above the bottom bar says how many changes are NOT saved, with a Retry button;
//   - the row is marked red (tr.row-unsaved);
//   - a failure caused by the network is retried by itself every 10 seconds and the moment the internet is back ("online");
//   - closing or leaving the page asks first while anything is unsaved (shared.js, beforeunload).
// The save sites (app.js saveRow, income.js saveIncome, all-payments.js storePayment) call markSaveFailed(key, retry, row, error) when a save
// fails and markSaveOk(key) when it succeeds or has nothing left to do. `retry` is that site's own save function: it re-reads the row's CURRENT
// values, so a retry can never write older numbers over newer ones; and a later good save of the same row removes the failure (same key).
// Only the failure from the network is retried by itself; any other error (for example "This function is locked") waits for the Retry button.

const SAVE_RETRY_MS = 10000;
const failedSaves = new Map();   // key -> { retry, network }
let saveRetryTimer = null, saveRetrying = false;

const isNetworkError = (e) => !!e && (e instanceof TypeError || /failed to fetch|network|load failed/i.test(String(e.message ?? e)));   // fetch rejects with a TypeError when offline

const saveFailureCount = () => failedSaves.size;

function markSaveFailed(key, retry, tr, error) {
  failedSaves.set(key, { retry, network: isNetworkError(error) });
  tr?.classList.add("row-unsaved");
  renderSaveFailed();
  scheduleSaveRetry();
  showFailedRow(tr);
}

// The banner sits over the bottom of the table: when the row that failed would be hidden under it, bring that row into view above it.
function showFailedRow(tr) {
  const bar = document.getElementById("save-failed");
  if (!tr?.isConnected || !bar) return;
  if (tr.getBoundingClientRect().bottom > bar.getBoundingClientRect().top) tr.scrollIntoView({ block: "center" });
}

function markSaveOk(key, tr) {
  tr?.classList.remove("row-unsaved");
  if (failedSaves.delete(key)) renderSaveFailed();
}

function renderSaveFailed() {
  let bar = document.getElementById("save-failed");
  if (!failedSaves.size) {
    bar?.remove();
    document.querySelectorAll("tr.row-unsaved").forEach((tr) => tr.classList.remove("row-unsaved"));
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "save-failed";
    bar.setAttribute("role", "alert");
    bar.innerHTML = `<div class="save-failed-text"><strong class="save-failed-en"></strong><span class="save-failed-ta">சேமிக்கப்படவில்லை. இணையத்தை சரிபார்த்து, மீண்டும் முயற்சி அழுத்தவும்.</span></div>
      <button type="button" class="save-failed-retry">Retry</button>`;
    bar.querySelector("button").addEventListener("click", () => retryFailedSaves(true));
    document.body.appendChild(bar);
  }
  const n = failedSaves.size;
  bar.querySelector(".save-failed-en").textContent = `Not saved: ${n} change${n === 1 ? "" : "s"}. Check the internet, then press Retry.`;
}

async function retryFailedSaves(manual = false) {
  if (saveRetrying || !failedSaves.size) return;
  const jobs = [...failedSaves.values()].filter((f) => manual || f.network);
  if (!jobs.length) return;
  saveRetrying = true;
  const button = document.querySelector("#save-failed .save-failed-retry");
  if (button) { button.disabled = true; button.textContent = "Retrying..."; }
  await Promise.allSettled(jobs.map((f) => f.retry()));   // each save marks itself failed again, or ok
  saveRetrying = false;
  renderSaveFailed();
  const again = document.querySelector("#save-failed .save-failed-retry");
  if (again) { again.disabled = false; again.textContent = "Retry"; }
  scheduleSaveRetry();
}

function scheduleSaveRetry() {
  clearTimeout(saveRetryTimer);
  saveRetryTimer = null;
  if ([...failedSaves.values()].some((f) => f.network)) saveRetryTimer = setTimeout(() => retryFailedSaves(false), SAVE_RETRY_MS);
}

window.addEventListener("online", () => retryFailedSaves(false));
