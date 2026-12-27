const client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let people = [];
let functionsList = [];
let ledgerEntries = [];
let selectedFunctionId = null;
// Whether the user has toggled the ledger table closed via the members
// count button — preserved across re-renders so a follow-up render
// (adding a new row, switching function, save success, etc.) doesn't
// un-hide the table behind their back.
let sheetCollapsed = false;
const saveTimers = {};

const $ = (id) => document.getElementById(id);

function setStatus(id, message, isError) {
  const el = $(id);
  el.textContent = message || "";
  el.className = "status " + (isError ? "error" : "ok");
}

// escapeHtml, formatMobile, syncHeaderTitleCollapse live
// in shared.js (loaded before this file) — kept as one copy with members.js.

// ---------- Login gate (Supabase Auth) ----------
// Shared admin login: users only type a password, the email is fixed in
// supabase-config.js (ADMIN_EMAIL). Supabase persists the session in
// localStorage automatically, so members.html sees the same session and
// refreshes across tabs / reloads don't force re-login until the JWT
// expires (default 1 hour, auto-refreshed by supabase-js).

$("gate-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = $("gate-password").value;
  const submitBtn = e.target.querySelector("button[type=submit]");
  submitBtn.disabled = true;   // no double-submits while signing in
  // (no text under the button any more: the dimmed button shows it is working, and a wrong password is shown inside the password box)
  const { error } = await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password,
  });
  if (error) {
    // Don't leak which of email/password was wrong — Supabase already
    // returns a generic "Invalid login credentials" for that reason.
    submitBtn.disabled = false;
    blinkGateError(submitBtn, error.message || "Sign-in failed.");
    return;
  }
  forgetAccountsTab();   // shared.js: a fresh login opens on the Overview
  startEarlyReads();     // early-reads.js: read the data while the green blink plays, not after it
  await playGateSuccess(submitBtn);
  unlockApp({ slide: true });
});

// Wrong password: blink the Login button red (entrance.css). Removing then
// re-adding the class (with a reflow between) restarts it on every failed try.
const GATE_ERROR_MS = 1600;   // a little longer than the 3 x 0.5s pulse in entrance.css
function blinkGateError(btn, message) {
  btn.classList.remove("gate-error");
  void btn.offsetWidth;
  btn.classList.add("gate-error");
  shakePasswordBox($("gate-password"), message);   // gate-motion.js: the password box shakes and says why for 1 second
  setTimeout(() => btn.classList.remove("gate-error"), GATE_ERROR_MS);
}

// Correct password: "Success" + the button blinks to green (entrance.css), and we
// wait for that to be seen before the gate slides away. GATE_SUCCESS_MS = the
// 0.9s blink plus a short hold on green.
const GATE_SUCCESS_MS = 1250;
function playGateSuccess(btn) {
  btn.dataset.label = btn.textContent;   // restored once the gate has left (unlockApp)
  btn.textContent = "Success";
  btn.classList.add("gate-success");
  coverPasswordBox(btn, $("gate-password"));   // gate-motion.js: the button slides onto the password box
  setStatus("gate-status", "", false);   // drop "Signing in..."
  return new Promise((resolve) => setTimeout(resolve, GATE_SUCCESS_MS));
}

// Landing animation (entrance.css). GATE_SLIDE_MS must match the duration of
// `#gate.gate-leaving` there; ENTER_LINGER_MS is just longer than the slowest
// staggered animation, so body.app-entering is removed only once all are done.
const GATE_SLIDE_MS = 650;
const ENTER_LINGER_MS = 1500;
const ENTER_STAGGER_ROWS = 14;   // only the first screenful of rows animates
let firstPaintDone = false;

// slide:true (fresh login) = the gate slides up like a curtain while the app
// animates in underneath; otherwise (auto-unlock) the gate is just hidden.
function unlockApp({ slide = false } = {}) {
  // Clear the password field so it doesn't sit in memory / can't be
  // recovered from the DOM after the gate is hidden.
  $("gate-password").value = "";
  const gate = $("gate");
  const submitBtn = $("gate-form").querySelector("button[type=submit]");
  if (slide) {
    gate.classList.add("gate-leaving");   // fixed overlay, slides up (entrance.css)
    setTimeout(() => {
      gate.classList.add("hidden");
      gate.classList.remove("gate-leaving");
      submitBtn.disabled = false;
      submitBtn.classList.remove("gate-success");
      resetPasswordCover(submitBtn);
      if (submitBtn.dataset.label) submitBtn.textContent = submitBtn.dataset.label;
    }, GATE_SLIDE_MS);
  } else {
    gate.classList.add("hidden");
    submitBtn.disabled = false;
  }
  // Skeleton + staggered fade-in. Must be set BEFORE #app is unhidden so the
  // animations start on its first paint.
  if (!firstPaintDone) document.body.classList.add("app-loading", "app-entering");
  $("app").classList.remove("hidden");
  // #app is display:none behind the gate, so header h1's offsetHeight read
  // as 0 when syncHeaderTitleCollapse() ran on the page's "load" event —
  // its only other triggers are resize/fonts.ready, neither of which fires
  // just from unhiding #app — leaving --header-h1-margin-collapse stuck at
  // 0px for the rest of the session. Re-run it now that h1 is actually
  // laid out, so the scrolled-state header height genuinely shrinks to fit
  // the (now correctly measured) title instead of just visually scaling
  // without reclaiming the freed space.
  syncHeaderTitleCollapse();
  // #gate-password's autofocus can scroll the page on short (mobile) viewports, and that residual scroll position does not
  // reset by itself once #gate is hidden and #app appears, so put it back at the top.
  window.scrollTo(0, 0);
  startEarlyReads();   // early-reads.js: already started by a fresh login; this is for a visitor who was signed in
  loadAll();
}

// Auto-unlock if a Supabase session already exists (returning visitor
// whose JWT hasn't expired, or someone who just logged in on members.html
// and came back). getSession() reads from localStorage synchronously
// under the hood but the API is async — we fire-and-forget here so the
// rest of the script can keep initializing without awaiting at top level.
// The gate is born invisible (.gate-pending) and only fades in once we know
// there's no session, so returning visitors never see it flash. The timeout
// is a failsafe so a slow/failed session check can't leave a blank page.
const revealGate = () => {
  $("gate").classList.remove("gate-pending");
  $("gate-form").querySelector('button[type="submit"]').disabled = false;   // gate-early.js dims it until this script is ready
};
const gateFailsafe = setTimeout(revealGate, 2000);
client.auth.getSession().then(({ data: { session } }) => {
  clearTimeout(gateFailsafe);
  if (session) unlockApp();
  else revealGate();
}).catch(revealGate);

// If the session is revoked/expires while the app is open (e.g. signOut
// from another tab), bounce back to the gate instead of leaving a
// dead-authenticated UI that silently 401s on every request.
client.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    $("app").classList.add("hidden");
    $("gate").classList.remove("hidden");
    forgetAccountsTab();   // shared.js: whoever signs in next starts on the Overview
    revealGate();   // an auto-unlocked visit never revealed it: don't bring it back invisible
    $("gate-password").value = "";
    setStatus("gate-status", "", false);
  }
});

// Logout button lives in the header (right end). signOutAndReload (shared.js)
// reloads after signOut so no stale in-memory state (open cells,
// debounced timers, cached data) survives past a logout.
$("logout-btn").addEventListener("click", () => {
  if (!window.confirm("Sign out?")) return;
  signOutAndReload(client);
});

// ---------- Scroll-compact shrink ----------
// Same architecture as members.html (see that file's HEART LOGIC index for
// the full reasoning): header + pills + #sheet-title + the ledger sheet's
// own thead all live in one shared .sticky-top-stack (style.css). .pills-
// inline and #sheet-title each shrink via transform:scale() (same
// technique as .members-filter-card — the whole element shrinks as one
// compositor-only unit instead of animating individual children's padding/
// font-size), so each needs its own JS-measured margin-collapse below.
// Measures .pills-inline specifically, not .sheet-filter-card itself —
// that outer card's own width must stay fixed at all times to keep
// matching the spreadsheet's width below it (see .sheet-filter-card's own
// comment in style.css), so it can't be the thing that scales. SCALE here
// must match body.is-compact .pills-inline's scale() in style.css.
const SHEET_FILTER_CARD_COMPACT_SCALE = 0.75;
function syncSheetFilterCardCollapse() {
  const pillsInline = document.querySelector(".pills-inline");
  if (!pillsInline) return;
  const collapse = -(pillsInline.offsetHeight * (1 - SHEET_FILTER_CARD_COMPACT_SCALE));
  document.documentElement.style.setProperty("--sheet-filter-card-margin-collapse", collapse + "px");
}
window.addEventListener("resize", syncSheetFilterCardCollapse);
window.addEventListener("load", syncSheetFilterCardCollapse);
if (document.fonts) document.fonts.ready.then(syncSheetFilterCardCollapse);
syncSheetFilterCardCollapse();
// The number of function pills (and thus how many lines they wrap onto) changes
// whenever functions are added or the user picks a different one — re-measuring only
// on load/resize left the card's real height uncorrected after that, the
// same undershoot bug fixed for members.html's pills card.
const sheetFilterCard = document.querySelector(".pills-inline");
if (sheetFilterCard) new MutationObserver(syncSheetFilterCardCollapse).observe(sheetFilterCard, { childList: true, subtree: true, characterData: true });

// #function-pills and #sheet-title's own text span both use
// nowrap + horizontal scroll once compact (style.css) so their content
// never wraps mid-line — but that means an overflowing one's tail end
// gets sliced off flat at the card's edge instead of ending cleanly.
// has-overflow toggles a CSS mask (style.css) that fades that edge into a
// "more content, scroll for it" cue instead — only applied when there's
// actually something to scroll to, so one that already fits (most year
// lists, most function names) is left untouched.
function syncPillRowOverflow() {
  document.querySelectorAll(".sheet-filter-card .pill-row, .sheet-title-inner > span").forEach((row) => {
    row.classList.toggle("has-overflow", row.scrollWidth > row.clientWidth + 1);
  });
}
window.addEventListener("resize", syncPillRowOverflow);
window.addEventListener("load", syncPillRowOverflow);
if (document.fonts) document.fonts.ready.then(syncPillRowOverflow);
syncPillRowOverflow();
if (sheetFilterCard) new MutationObserver(syncPillRowOverflow).observe(sheetFilterCard, { childList: true, subtree: true, characterData: true });

// Same transform:scale() + margin-collapse technique as
// syncSheetFilterCardCollapse above, for #sheet-title (the function
// name/year heading + குடும்பத் தலைவர்கள் toggle button). SCALE here must match
// body.is-compact #sheet-title's scale() in style.css.
const SHEET_TITLE_COMPACT_SCALE = 0.7;
function syncSheetTitleCollapse() {
  // Deferred one frame: .sheet-title-inner's width is calc(100%/0.7) of
  // #sheet-title (style.css), and right when this runs off the
  // updateSheetTitle() MutationObserver — synchronously, in the same
  // microtask as the innerHTML change that triggered it — that percentage
  // can still resolve against a not-yet-settled layout, measuring a
  // taller-than-real offsetHeight (confirmed directly: called once inline
  // it read 90px/-27px margin-collapse for a title that actually renders
  // at 44px/-13.2px once layout has genuinely settled, calling it again
  // moments later). Waiting a frame lets the browser finish laying out
  // the new content before measuring it, same fix in spirit as the
  // is-compact toggle immediately below being synchronous.
  requestAnimationFrame(() => {
    const title = document.getElementById("sheet-title");
    if (!title) return;
    // The page is always in the compact state (body.is-compact), so this is simply the real height of the title as shown.
    const scrolledHeight = title.offsetHeight;
    const collapse = -(scrolledHeight * (1 - SHEET_TITLE_COMPACT_SCALE));
    document.documentElement.style.setProperty("--sheet-title-margin-collapse", collapse + "px");
  });
}
window.addEventListener("resize", syncSheetTitleCollapse);
window.addEventListener("load", syncSheetTitleCollapse);
if (document.fonts) document.fonts.ready.then(syncSheetTitleCollapse);
syncSheetTitleCollapse();
// updateSheetTitle() replaces #sheet-title's entire innerHTML (new function
// name/year, new குடும்பத் தலைவர்கள் count) every time the user picks a different
// year/function — same re-measure-on-content-change need as the pills card.
const sheetTitleEl = document.getElementById("sheet-title");
if (sheetTitleEl) new MutationObserver(syncSheetTitleCollapse).observe(sheetTitleEl, { childList: true, subtree: true, characterData: true });
// Belt-and-suspenders on top of the MutationObserver+rAF above: measured
// directly (not just theorized) that the very first post-mutation
// measurement can still land on a transient, too-tall value that never
// self-corrects on its own afterward — confirmed by re-calling
// syncSheetTitleCollapse() manually well after the fact and getting a
// smaller, stable number instead. Rather than chase the exact async cause
// (font shaping/metrics finishing late is the leading suspect, but
// document.fonts.ready is already wired above and didn't catch it),
// ResizeObserver reacts to the actual outcome — #sheet-title's real
// rendered size changing, whatever the reason — so it self-corrects
// whenever that settles, instead of gambling on one specific timing hook
// being the right one. margin-bottom (what this writes) doesn't affect
// #sheet-title's own border-box size, so this can't retrigger itself.
if (sheetTitleEl) new ResizeObserver(syncSheetTitleCollapse).observe(sheetTitleEl);

if (sheetTitleEl) new MutationObserver(syncPillRowOverflow).observe(sheetTitleEl, { childList: true, subtree: true, characterData: true });

// ---------- Data loading ----------

let startTabChosen = false;   // the opening tab is chosen once; loadAll runs again after some changes
async function loadAll() {
  // people and functions do not depend on each other: one round trip instead of two. The pills (whose title shows
  // the member count) are drawn once both are in.
  try {
    await Promise.all([loadPeople(), loadFunctions(), loadFunds()]);   // loadFunds: income.js
    if (!startTabChosen) { startTabChosen = true; incomeView = startingIncomeView(); applySheetVisibility(); }   // income.js: Overview after a login, else the tab last used
    renderFunctionPills();
    await loadLedgerEntries();
  } finally {
    // Success or failure, drop the skeleton; let the entrance animations
    // finish before removing their class.
    document.body.classList.remove("app-loading");
    if (!firstPaintDone) {
      firstPaintDone = true;
      setTimeout(() => document.body.classList.remove("app-entering"), ENTER_LINGER_MS);
    }
  }
}

// Tags the first screenful of rows with --i so entrance.css can stagger them.
// Only runs during the landing animation: later renders (filtering, ticking,
// saving) stay instant.
function staggerFirstRows() {
  if (!document.body.classList.contains("app-entering")) return;
  const rows = $("sheet-body").rows;
  const count = Math.min(rows.length, ENTER_STAGGER_ROWS);
  for (let i = 0; i < count; i++) rows[i].style.setProperty("--i", i);
}

const peopleQuery = () => client.from("people").select("*").order("member_no", { ascending: true, nullsFirst: false }).order("name");
async function loadPeople() {
  const { data, error } = await (takeEarly("people") ?? peopleQuery());   // early-reads.js
  if (error) {
    setStatus("sheet-status", "Error loading members: " + error.message, true);
    return;
  }
  people = data.sort(compareMembers);   // தலைக்கட்டு first, then Others (member-order.js). Family table order (member-order.js), not S.No. alone: S.No. repeats in every table
}

const functionsQuery = () => client.from("functions").select("*").order("year", { ascending: false });
async function loadFunctions() {
  const { data, error } = await (takeEarly("functions") ?? functionsQuery());
  if (error) {
    setStatus("sheet-status", "Error loading functions: " + error.message, true);
    return;
  }
  functionsList = data;
}

// One pill per function, oldest year first ("தை திருவிழா (2026)", "தை திருவிழா (2027)"): a single tap picks the year and
// the function together. (The database hands them back newest first, so they are sorted here.)
// The function the Accounts page opens on. Change the year here when the society moves on.
const DEFAULT_FUNCTION = { name: "தை திருவிழா", year: 2027 };
const pillOrder = () => [...functionsList].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));

// Which function is open: the one already picked, else (nothing valid picked yet) தை திருவிழா 2027 (DEFAULT_FUNCTION). If it is not in
// the database, fall back to this year's first function, or the newest year's if this year has none. Also used by early-reads.js.
function pickFunctionId(list, currentId) {
  const funcs = [...list].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
  if (funcs.some((f) => f.id === currentId)) return currentId;
  const preferred = funcs.find((f) => f.name === DEFAULT_FUNCTION.name && f.year === DEFAULT_FUNCTION.year);
  const thisYear = new Date().getFullYear();
  const year = funcs.some((f) => f.year === thisYear) ? thisYear : funcs.at(-1)?.year;
  return preferred?.id ?? funcs.find((f) => f.year === year)?.id ?? null;
}

function renderFunctionPills() {
  const funcs = pillOrder();
  selectedFunctionId = pickFunctionId(functionsList, selectedFunctionId);
  $("function-pills").innerHTML = funcs
    .map((f) => `<button type="button" class="pill ${f.id === selectedFunctionId ? "active" : ""}" data-function="${f.id}">${escapeHtml(functionLabel(f))}</button>`)
    .join("");
  updateSheetTitle();
}

function updateSheetTitle() {
  const f = functionsList.find((f) => f.id === selectedFunctionId);
  const title = f ? functionLabel(f) : "Ledger Sheet";
  // Sets .sheet-title-inner's content, not #sheet-title's own — #sheet-
  // title itself is a fixed, permanent outer box (style.css) that always
  // exactly matches the spreadsheet's width, so its left edge never
  // drifts; .sheet-title-inner is the part that actually scales/shrinks
  // once compact.
  $("sheet-title").querySelector(".sheet-title-inner").innerHTML =
    `<span>${escapeHtml(title)}</span>` +
    // Print / save as PDF: on the title's own line, at its right end (style.css .print-btn); print.js.
    (f ? printButtonHtml() : "") +
    // The வரவு and செலவு buttons sit together on the line(s) below the title (style.css .title-actions).
    `<div class="title-actions">` +
      // வரவு (income) is a label with its buttons in one group, so the label never wraps away from them. The
      // group is a <div>/<strong>, not a direct-child <span>, on purpose: style.css and syncPillRowOverflow
      // treat the title's direct-child <span> as the title TEXT.
      `<div class="title-group"><strong class="title-group-label">வரவு:</strong>` +
        // tabs-menu.js: on a phone these tabs are ONE dropdown button; wider than that they are the same pills as always.
        tabsMenuHtml(
          allButtonHtml() +   // all-view.js: the All tab, before தலைக்கட்டு
          (headTaxOff(selectedFunctionId) ? "" : `<button type="button" id="toggle-members-btn" class="members-toggle ${sheetCollapsed ? "" : "active"}">தலைக்கட்டு - ${headCount()}</button>`) +   // tab-manage.js: தலைக்கட்டு can be switched off for a function
          incomeButtonsHtml() +   // income.js: the extra வரவு buttons (INCOME_KINDS)
          expenseMenuButtonHtml()   // income.js: செலவு again, shown inside the dropdown on a phone only (tabs-menu.css)
        ) +
      `</div>` +
      // செலவு (expense): one button; its table (income.js, EXPENSE_KIND) replaces the members sheet while it is open.
      expenseButtonHtml() +
      settingsPillHtml() +   // receipt-settings.js: the round gear + "Next 107" pill, after செலவு
    `</div>`;
  // Respect the user's collapse toggle across re-renders — updateSheetTitle
  // is called after adding a row / switching function / saving, and used to
  // unconditionally un-hide the sheet, popping it back open behind the
  // user's back. Now driven by sheetCollapsed state instead.
  applySheetVisibility();
  syncIncomeView();    // income.js: keeps the செலவு / வரவு table in step with the selected function
}

// The members sheet is hidden when the user collapsed it OR the செலவு table or an income table is showing instead. .sheet-thead-wrap
// lives in .sticky-top-stack and .sheet-tbody-wrap in <main> (see that HEART LOGIC comment in style.css), so both
// need toggling together. Also sets the active look of the members and செலவு buttons.
function applySheetVisibility() {
  const hide = sheetCollapsed || !!incomeView;
  $("sheet-tbody-wrap").classList.toggle("hidden", hide);
  $("sheet-thead-wrap").classList.toggle("hidden", hide);
  $("toggle-members-btn")?.classList.toggle("active", !hide);
}

$("sheet-title").addEventListener("click", (e) => {
  if (!e.target.closest("#toggle-members-btn")) return;
  // From the செலவு or an income view this button just goes back to the members sheet; otherwise it
  // collapses/expands the sheet as before.
  sheetCollapsed = incomeView ? false : !sheetCollapsed;
  setIncomeView(null);     // income.js: leaves the செலவு / வரவு view and runs applySheetVisibility()
});

// Switching function: first finish saving what was typed (it belongs to the function being left, and the next
// load must see it), then switch.
$("function-pills").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-function]");
  if (!btn) return;
  await flushPendingCellSaves();
  selectedFunctionId = btn.dataset.function;
  renderFunctionPills();
  await loadLedgerEntries();
});

const ledgerQuery = (funcId) => client.from("ledger_entries").select("*").eq("function_id", funcId);
async function loadLedgerEntries() {
  const funcId = selectedFunctionId;
  if (!funcId) {
    ledgerEntries = [];
    $("sheet-body").innerHTML = "";
    return;
  }
  const [{ data, error }] = await Promise.all([takeEarly(`ledger|${funcId}`) ?? ledgerQuery(funcId), absentColumnExists(), paidDateColumnExists()]);   // early-reads.js   // absent.js, paid-date.js: asked once
  if (funcId !== selectedFunctionId) return;   // the user clicked another pill while this was loading: that load wins
  if (error) {
    setStatus("sheet-status", "Error loading sheet: " + error.message, true);
    return;
  }
  ledgerEntries = data;
  refreshHeadCount();   // absent.js: the title was drawn before this function's Ab. ticks were known
  renderSheet();
  if (incomeView === ALL_VIEW) renderAllView();   // all-view.js: the All tab shows this function's receipts and head tax too
}

// ---------- Sheet rendering ----------

// Every function's Ledger Sheet lists all members except those marked "Avoid".
// HEART LOGIC — "Avoid" (set on the members page) means the person is no
// longer active (e.g. deceased). They're hidden from this and every future
// function's Ledger Sheet, EXCEPT a function where they already have an
// existing ledger_entries row — that historical record stays visible.
function peopleForCurrentFunction() {
  const f = functionsList.find((f) => f.id === selectedFunctionId);
  // The rule itself (the "avoid" flag) lives in ../function-rules.js, shared with the dashboard.
  // ledgerEntries here are already only this function's rows.
  return eligiblePeople(people, f, ledgerEntries);
}

// Everyone who belongs to the open function, avoided people included (the All tab fades those itself): leaves out only the people
// who were created after its day (created_at, ../function-rules.js). ledgerEntries are this function's rows.
function peopleOfThisFunction() {
  return joinedPeople(people, functionsList.find((f) => f.id === selectedFunctionId), ledgerEntries);
}

// தலைக்கட்டு வரி (stored as "santha") is a fixed price the admin sets per function (Dashboard) — house heads are
// just ticked/unticked here, never allowed to type a custom amount.
function currentSanthaAmount() {
  const f = functionsList.find((f) => f.id === selectedFunctionId);
  return Number(f?.santha_amount ?? 1000);
}

// S.No. shown on this sheet is a plain running count for whoever's actually on
// it — not the person's permanent member_no, which has gaps once a function's
// people-Type restriction excludes some members.
function entryRows() {
  const entryMap = Object.fromEntries(ledgerEntries.map((e) => [e.person_id, e]));
  // Only தலைக்கட்டு members: the Others (donors) are listed on the Members page's Donors tab, never on this sheet (owner, 12 Dec).
  return peopleForCurrentFunction().filter(isThalaikattu).map((p, idx) => ({
    p,
    seq: idx + 1,
    e: entryMap[p.id] || { receipt_no: "", santha: 0, santha_checked: false, total: 0, paid: "" },
  }));
}

// The ஊர் filter is a dropdown of the places actually on this sheet (A-Z), so nobody has to type a spelling.
// Options are rebuilt only when the list changes, so an open dropdown is never disturbed. A place that has
// vanished (another function was picked) quietly goes back to அனைத்தும்.
function fillPlaceFilter(rows) {
  const select = $("filter-place");
  const places = [...new Set(rows.map(({ p }) => (p.place || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ta"));
  const signature = places.join("\n");
  if (select.dataset.signature === signature) return;
  const keep = places.includes(select.value) ? select.value : "";
  select.innerHTML = `<option value="">அனைத்தும்</option>` + places.map((pl) => `<option value="${escapeHtml(pl)}">${escapeHtml(pl)}</option>`).join("");
  select.value = keep;
  select.dataset.signature = signature;
}

function renderSheet() {
  const rows = entryRows();
  const santhaAmount = currentSanthaAmount();

  const snoQ = $("filter-sno").value.trim().toLowerCase();
  const nameQ = $("filter-name").value.trim().toLowerCase();
  fillPlaceFilter(rows);
  const nameEnQ = $("filter-name-en").value.trim().toLowerCase();
  const placeQ = $("filter-place").value;
  const receiptQ = $("filter-receipt").value.trim().toLowerCase();
  const mobileQ = $("filter-mobile").value.replace(/\s+/g, "");
  const santhaQ = $("filter-santha").value;

  const visible = rows.filter(({ p, seq, e }) => {
    if (snoQ && !String(seq).includes(snoQ)) return false;
    if (!nameFilterHits(nameQ, displayName(p), p.name_en, p.name) || !nameFilterHits(nameEnQ, displayName(p), p.name_en, p.name)) return false;   // either box finds the Tamil or the English name (shared.js)
    if (placeQ && (p.place || "").trim() !== placeQ) return false;
    if (mobileQ && !String(p.mobile ?? "").replace(/\s+/g, "").includes(mobileQ)) return false;
    if (receiptQ && !String(e.receipt_no || "").toLowerCase().includes(receiptQ)) return false;
    if (santhaQ === "paid" && !e.santha_checked) return false;
    if (santhaQ === "unpaid" && (e.santha_checked || e.absent)) return false;   // an absent person is not expected to pay
    return true;
  });

  $("sheet-body").innerHTML = visible
    .map(({ p, seq, e }) => { const who = displayName(p); return `<tr data-person="${p.id}"${absentRowClass(e) && ` class="${absentRowClass(e).trim()}"`}>
        <td>${seq}</td>
        ${absentCellHtml(e, who)}
        <td><input type="text" class="f-receipt" ${ariaLabelAttr(SHEET_LABELS.receipt, who)} value="${escapeHtml(e.receipt_no || "")}" inputmode="numeric" /></td>
        <td><input type="text" class="f-name" ${ariaLabelAttr(SHEET_LABELS.name, who)} value="${escapeHtml(displayName(p))}" readonly /></td>
        <td><input type="text" class="f-name-en" ${ariaLabelAttr(SHEET_LABELS.nameEn, who)} value="${escapeHtml(p.name_en ?? "")}" readonly /></td>
        <td><input type="text" class="f-place" ${ariaLabelAttr(SHEET_LABELS.place, who)} value="${escapeHtml(p.place ?? "")}" readonly /></td>
        <td><input type="text" class="f-mobile" ${ariaLabelAttr(SHEET_LABELS.mobile, who)} value="${escapeHtml(formatMobile(p.mobile))}" readonly /></td>
        <td>
          <div class="santha-cell">
            <input type="checkbox" class="f-santha-check" ${ariaLabelAttr(SHEET_LABELS.santha, who)} data-amount="${santhaAmount}" ${e.santha_checked ? "checked" : ""} ${e.absent ? "disabled data-absent-off=\"1\"" : ""} />
            <span class="santha-amount ${e.santha_checked ? "" : "faded"}">${formatRupees(santhaAmount)}</span>
            ${receiptIconButton(e.santha_checked, who)}
          </div>
        </td>
        <td class="note-cell"><input type="hidden" class="f-paid" value="${escapeHtml(e.paid || "")}" />${noteButton(e.paid || "", who)}</td>
      </tr>`; })
    .join("");

  staggerFirstRows();
  updateTotalsBanner(rows);
}

// Column names for the row controls' accessible labels (same words as the table header in index.html).
const SHEET_LABELS = { receipt: "இரசீது எண்", name: "பெயர்", nameEn: "English Name", place: "Home Address", mobile: "மொபைல் எண்", santha: "தலைக்கட்டு வரி" };

function updateTotalsBanner(rows) {
  // Collected = what is ticked so far; / total = every head on this sheet paying the head tax; Need = the part still to collect
  const collected = rows.reduce((sum, { e }) => sum + Number(e.total), 0);
  $("totals-total").textContent = formatRupees(collected);
  const expected = absentCountable(rows) * currentSanthaAmount();   // absent.js: the absent do not give it
  $("totals-expected").textContent = formatRupees(expected);
  $("totals-need").textContent = formatRupees(Math.max(expected - collected, 0));   // still to collect
}

// #sheet-thead-wrap itself doesn't scroll horizontally (overflow:hidden —
// same reasoning as members.html's .members-thead-wrap) so a horizontal
// drag on the body table mirrors onto it here, keeping columns aligned on
// narrow screens (this table has a mobile min-width, same as members.html's).
$("sheet-tbody-wrap").addEventListener("scroll", () => {
  $("sheet-thead-wrap").scrollLeft = $("sheet-tbody-wrap").scrollLeft;
});
// Same for the வரவு / செலவு tables, but both ways: their pinned header follows the rows sideways, and a swipe on the header
// itself (it scrolls too, without a scrollbar: expenses.css) moves the rows. Only the box the finger is on drives the other one:
// if each copied the other's position, the copies echoed back and forth and the swipe stuttered. The finger's box stays the driver
// for a moment after it lifts (the swipe keeps gliding), then the rows take over again.
(() => {
  const rows = $("income-tbody-wrap"), head = $("income-thead-wrap");
  let driver = rows, release;
  const grab = (box) => () => { clearTimeout(release); driver = box; if (box === head) headDrive(true); };   // head-follow.js: tablets and laptops follow by CSS
  const letGo = () => { clearTimeout(release); release = setTimeout(() => { driver = rows; headDrive(false); }, 900); };
  for (const box of [rows, head]) {
    for (const start of ["touchstart", "pointerdown", "wheel"]) box.addEventListener(start, grab(box), { passive: true });
    for (const end of ["touchend", "touchcancel", "pointerup", "wheel"]) box.addEventListener(end, letGo, { passive: true });
  }
  const follow = (from, to) => from.addEventListener("scroll", () => { if (driver === from) to.scrollLeft = from.scrollLeft; }, { passive: true });
  rows.addEventListener("scroll", () => { if (driver === rows && !headFollowedByCss()) head.scrollLeft = rows.scrollLeft; }, { passive: true });   // phones: the script; elsewhere head-follow.css
  follow(head, rows);
})();

// Debounced re-render so fast typing in a filter doesn't force a full
// re-render on every keystroke — and flushes any in-flight debounced
// cell saves first, so a value the user just typed into an f-receipt/
// paid input isn't lost when innerHTML gets replaced. debounce()
// itself lives in shared.js (used by both pages).
// Returns a promise that settles when those saves are done (the pill handlers wait for it).
function flushPendingCellSaves() {
  const saves = Object.keys(saveTimers).map((personId) => {
    const { timer, funcId, tr } = saveTimers[personId];
    clearTimeout(timer);
    delete saveTimers[personId];
    return saveRow(personId, tr, funcId);
  });
  return Promise.allSettled(saves);   // a failed save already shows its own error; it must not stop the pill switch
}
registerLeaveSaver(flushPendingCellSaves);   // shared.js: also runs when the tab is hidden or closed
function requestRenderSheet() {
  flushPendingCellSaves();
  renderSheet();
}
const debouncedRequestRenderSheet = debounce(requestRenderSheet, FILTER_DEBOUNCE_MS);

[
  "filter-sno",
  "filter-name",
  "filter-name-en",
  "filter-mobile",
  "filter-receipt",
].forEach((id) => $(id).addEventListener("input", debouncedRequestRenderSheet));
// The santha filter is a <select> — change fires once per commit, no need
// to debounce or flush (its transition is intentional, not typing).
$("filter-santha").addEventListener("change", renderSheet);
$("filter-place").addEventListener("change", renderSheet);

// One row's money is just the ticked தலைக்கட்டு வரி. It is still saved as `total` (the Dashboard sums that column);
// there is no மொத்தம் column on screen any more, since it would only repeat the head tax.
const rowTotal = (v) => v.santha;

function rowValues(tr) {
  const santhaCheck = tr.querySelector(".f-santha-check");
  return {
    receipt_no: tr.querySelector(".f-receipt").value.trim(),
    santhaChecked: santhaCheck.checked,
    santha: santhaCheck.checked ? Number(santhaCheck.dataset.amount) : 0,
    paid: tr.querySelector(".f-paid").value.trim(),
    absent: tr.querySelector(".f-absent-check")?.checked,   // undefined: a donor's row has no box (absent.js)
  };
}

// funcId is the function the row belonged to when it was edited (scheduleSave captures it), NOT whatever pill is
// selected by the time a debounced save fires.
async function saveRow(personId, tr, funcId) {
  const v = rowValues(tr);
  const total = rowTotal(v);

  const payload = {
    function_id: funcId,
    person_id: personId,
    receipt_no: v.receipt_no,
    santha: v.santha,
    santha_checked: v.santhaChecked,
    total,
    paid: v.paid,
  };
  // receipt-duplicate.js: a number another line anywhere in the project already carries is left out of the save (the rest of the row still saves)
  const savedNumber = funcId === selectedFunctionId ? ledgerEntries.find((e) => e.person_id === personId)?.receipt_no ?? "" : "";
  const clash = await receiptWriteClash(v.receipt_no, tr, funcId, savedNumber);
  if (clash) { delete payload.receipt_no; refuseTypedNumber(tr.querySelector(".f-receipt"), v.receipt_no, savedNumber); }
  const paidOn = paidOnForSave(personId, funcId, v.santhaChecked);   // paid-date.js: the day the tick was made; undefined = not sent
  if (paidOn !== undefined) payload.paid_on = paidOn;
  if (absentSupported && v.absent !== undefined) payload.absent = v.absent;   // never sent before migrate-absent.sql has run: the unknown column would fail the whole save
  let error;
  try {
    ({ error } = await trackedSave(client.from("ledger_entries").upsert(payload, { onConflict: "function_id,person_id" })));
  } catch (networkError) {
    error = networkError;   // a dead network rejects instead of answering with an error: same message, same "not saved"
  }
  const failKey = `ledger|${funcId}|${personId}`;   // save-failures.js
  if (error) {
    setStatus("sheet-status", "Error saving row: " + error.message, true);
    markSaveFailed(failKey, () => saveRow(personId, tr, funcId), tr, error);
    return false;
  }
  markSaveOk(failKey, tr);
  if (funcId !== selectedFunctionId) return true;   // saved, but another function is on screen now: nothing here to update
  setStatus("sheet-status", clash, !!clash);
  tr.classList.add("row-saved");
  setTimeout(() => tr.classList.remove("row-saved"), ROW_SAVE_BLINK_MS);
  const idx = ledgerEntries.findIndex((e) => e.person_id === personId);
  if (idx >= 0) ledgerEntries[idx] = { ...ledgerEntries[idx], ...payload };
  else ledgerEntries.push(payload);
  updateTotalsBanner(entryRows());
  return true;   // saveRow answers whether the row reached the database (santhaTicked takes a tick back when it did not)
}

function scheduleSave(personId, tr, immediate) {
  const funcId = selectedFunctionId;   // captured now, see saveRow
  clearTimeout(saveTimers[personId]?.timer);
  if (immediate) {
    delete saveTimers[personId];
    return saveRow(personId, tr, funcId);
  } else {
    const timer = setTimeout(() => {
      delete saveTimers[personId];
      saveRow(personId, tr, funcId);
    }, SAVE_DEBOUNCE_MS);
    saveTimers[personId] = { timer, funcId, tr };
  }
}

$("sheet-body").addEventListener("input", (e) => {
  const tr = e.target.closest("tr");
  if (!tr) return;
  scheduleSave(tr.dataset.person, tr, false);
});

// A தலைக்கட்டு வரி box was ticked or unticked in a row. Shared by this sheet and the All tab (all-view.js), whose rows have the same
// .f-receipt / .f-santha-check / .santha-amount controls.
async function santhaTicked(checkbox) {
  const tr = checkbox.closest("tr");
  tr.querySelector(".santha-amount").classList.toggle("faded", !checkbox.checked);
  syncAbsentRow(tr);   // absent.js: a paid head tax switches the Ab. box off
  notePaidTick(tr.dataset.person, checkbox.checked);   // paid-date.js: a tick is a new payment (today); an untick clears the day
  const receiptInput = tr.querySelector(".f-receipt");
  if (!checkbox.checked && receiptInput.value.trim()) { giveBackReceiptNumber(receiptInput.value.trim()); receiptInput.value = ""; }   // money removed: its receipt number goes too (money-rules.js)
  const receiptBefore = receiptInput.value.trim(), tbodyId = tr.closest("tbody")?.id;
  let takenNumber = "";   // the number THIS tick used up (given back by Cancel)
  if (checkbox.checked && !receiptBefore) {
    takenNumber = await takeReceiptNumber();   // receipt-settings.js: "" when not set up or the shared counter cannot be reached; otherwise a moment for the database
    if (!checkbox.checked) { giveBackReceiptNumber(takenNumber); return; }   // unticked while the number was on its way: nothing was used
    if (receiptInput.value.trim()) { giveBackReceiptNumber(takenNumber); takenNumber = ""; }   // ticked, unticked and ticked again: an earlier tick's number arrived first, this one keeps it
    else receiptInput.value = takenNumber;
  }
  const saved = scheduleSave(tr.dataset.person, tr, true);
  syncReceiptIcon(tr);   // receipt-icon.js: coloured and clickable while ticked, faded when not
  if (checkbox.checked) {
    openReceiptBox(tr, () => undoSanthaTick(tr, tbodyId, receiptBefore, takenNumber));   // receipt.js: offers WhatsApp / a printed receipt / Save and close; sends nothing by itself
    saved.then((ok) => { if (!ok) revertFailedTick(tr, tbodyId, receiptBefore, takenNumber); });
  }
}

// (see the end of santhaTicked) The save of a NEW tick failed: nothing was stored, so no receipt may be handed out for it. The tick goes back, the receipt box closes
// and the number returns to the counter. Quiet on purpose (no second save): the "Error saving row" message stays on screen.
function revertFailedTick(tr, tbodyId, receiptBefore, takenNumber) {
  const row = tr.isConnected ? tr : document.querySelector(`#${tbodyId} tr[data-person="${tr.dataset.person}"]`);
  const checkbox = row?.querySelector(".f-santha-check");
  if (!checkbox?.checked) return;   // gone, already taken back by Cancel, or unticked by hand
  if (!receiptBox.classList.contains("hidden") && receiptRow?.dataset.person === row.dataset.person) closeReceiptBox();   // receipt.js
  row.querySelector(".f-receipt").value = receiptBefore;
  checkbox.checked = false;
  row.querySelector(".santha-amount").classList.add("faded");
  syncAbsentRow(row);
  syncReceiptIcon(row);
  if (takenNumber) giveBackReceiptNumber(takenNumber);
  if (incomeView === ALL_VIEW) updateAllTotal(); else updateTotalsBanner(entryRows());
}

// Cancel in the receipt box: the tick that opened it is taken back, with the receipt number it used (the number the row had before is restored, the one the counter
// handed out goes back to the counter). The row is looked up again: the table may have been redrawn while the box was open.
function undoSanthaTick(tr, tbodyId, receiptBefore, takenNumber) {
  const row = tr.isConnected ? tr : document.querySelector(`#${tbodyId} tr[data-person="${tr.dataset.person}"]`);
  const checkbox = row?.querySelector(".f-santha-check");
  if (!checkbox?.checked) return;   // gone, or already unticked by hand
  row.querySelector(".f-receipt").value = receiptBefore;
  checkbox.checked = false;
  checkbox.dispatchEvent(new Event("change", { bubbles: true }));   // the page reacts exactly as to an untick (saves, faded price, icon off, All-tab total)
  if (takenNumber) giveBackReceiptNumber(takenNumber);
}

$("sheet-body").addEventListener("change", (e) => {
  if (e.target.classList.contains("f-santha-check")) santhaTicked(e.target);
});
