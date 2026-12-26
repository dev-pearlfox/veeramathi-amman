// Helpers shared by index.html (app.js) and members.html (members.js). Kept
// as one copy so heart-logic rules and formatting behavior can't drift
// between the two pages — include this script before app.js/members.js.

// Shared timing constants — pulled out of app.js/members.js so they stay
// in sync and are trivial to tune in one place.
const SAVE_DEBOUNCE_MS = 700;   // inline cell save debounce (ledger sheet)
const FILTER_DEBOUNCE_MS = 150; // filter re-render debounce (both pages)
const ROW_SAVE_BLINK_MS = 1200; // "row-saved" CSS class removal
const ROW_ADDED_BLINK_MS = 1100; // how long blinkRow() keeps its class (3 x 0.35s + a little)
const STATUS_OK_CLEAR_MS = 2500; // auto-clear "Saved."/"Added." messages

// Flash a table row 3 times: kind "ok" = green (saved), "error" = red (could not save). The CSS is
// `row-blink-ok` / `row-blink-error` in style.css; ROW_ADDED_BLINK_MS matches its 3 x 0.35s.
function blinkRow(tr, kind) {
  clearTimeout(tr._blinkTimer);
  tr.classList.remove("row-blink-ok", "row-blink-error");
  void tr.offsetWidth;   // forces a reflow so the animation restarts if it was already running
  const cls = `row-blink-${kind}`;
  tr.classList.add(cls);
  tr._blinkTimer = setTimeout(() => tr.classList.remove(cls), ROW_ADDED_BLINK_MS);
}

// Blink a row once it has STOPPED moving (owner request 30 Dec). blinkRow() starts at once, but a smooth scroll to a row far down a long list takes longer
// than the 3 blinks, so the blink was over before the row arrived. This waits until the row's place on the screen has not changed for STILL_FRAMES frames
// (about 130 ms; a row that needs no scrolling blinks after that short wait), then blinks it. Gives up waiting after GIVE_UP_MS and blinks anyway.
// A row that was drawn again meanwhile (no longer in the page) is left alone, like blinkRow() would be.
const BLINK_STILL_FRAMES = 8;
const BLINK_GIVE_UP_MS = 2500;
function blinkRowWhenStill(tr, kind) {
  let lastTop = null, stillFrames = 0;
  const started = performance.now();
  const look = () => {
    if (!tr.isConnected) return;
    const top = Math.round(tr.getBoundingClientRect().top);
    stillFrames = top === lastTop ? stillFrames + 1 : 0;
    lastTop = top;
    if (stillFrames >= BLINK_STILL_FRAMES || performance.now() - started > BLINK_GIVE_UP_MS) blinkRow(tr, kind);
    else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Accessible name for a table-cell control. In both tables the column headers live in a separate <table> (the scrolling
// split), so a screen reader would read a bare "edit text". This gives it "column - who" (who = member name or row number).
// The name to show for a person. An Others member may have no Tamil name (people.name is empty): the English one is used then.
const displayName = (p) => p.name || p.name_en || "";

function ariaLabelAttr(column, who) {
  return `aria-label="${escapeHtml(who === undefined || who === "" ? column : `${column} - ${who}`)}"`;
}

// Mobile numbers display as: first 5 digits, space, the rest (98765 43210); a number from another country as "+971 501234567".
// For reading only: the saved value and the box while editing have no spaces. (country-codes.js decides what the code is.)
function formatMobile(value) {
  const { dial, national } = splitMobile(value);
  if (!String(value ?? "").trim().startsWith("+")) return groupNational(dial, national);
  return dial ? `${dial} ${groupNational(dial, national)}` : national;
}

// Mobile number fields only accept digits and "+" as the user types.
function filterMobileInput(el) {
  const cleaned = el.value.replace(/[^\d+]/g, "");
  if (cleaned !== el.value) el.value = cleaned;
}

// A saved member mobile must be exactly 10 digits for India (blank is allowed: the number is optional); a number with another
// country's code ("+971...") needs a code from the list and 4 or more digits, 15 at most with the code (the international limit).
// Returns null when OK, otherwise the message to show the user.
const MOBILE_DIGITS = 10;
function internationalMobileError(raw) {
  const { dial, national } = splitMobile(raw);
  if (!dial) return "That country code is not on the list: pick the country with the code button in front of the number.";
  if (!/^\d+$/.test(national)) return "Mobile number must be digits only.";
  const most = 15 - (dial.length - 1);
  if (national.length < 4 || national.length > most) return `A ${dialName(dial)} number (${dial}) needs 4 to ${most} digits (you entered ${national.length}).`;
  return null;
}
function mobileError(value) {
  const raw = String(value ?? "").replace(/\s+/g, "");
  if (raw.startsWith("+")) return internationalMobileError(raw);
  const digitsOnly = /^\d+$/.test(raw);
  if (raw === "" || (digitsOnly && raw.length === MOBILE_DIGITS)) return null;
  if (!digitsOnly) return `Mobile number must be ${MOBILE_DIGITS} digits, numbers only.`;
  return `Mobile number must be exactly ${MOBILE_DIGITS} digits (you entered ${raw.length}).`;
}

// Money boxes show Indian grouping (12,34,567) while not being edited and plain digits while typing, like the mobile
// numbers. editMoneyBox on focus, showMoneyBox on leaving; formatMoney / parseMoney live in ../money-format.js.
function editMoneyBox(el) { el.value = el.value.replace(/,/g, ""); }
function showMoneyBox(el) { if (el.value.trim() !== "") el.value = formatMoney(parseMoney(el.value)); }

// Number-only fields (S.No, Roll No, etc.) only accept digits as the user types.
function filterDigitsInput(el) {
  const cleaned = el.value.replace(/[^\d]/g, "");
  if (cleaned !== el.value) el.value = cleaned;
}

// HEART LOGIC — do not change without asking (transform, not font-size, for
// the title's shrink — see members.html's HEART LOGIC index, point 3, for
// the full reasoning: animating font-size on wrapping text causes a
// discrete, unsmoothable jump exactly when it collapses from 2 lines to 1).
// Shared by index.html and members.html — both use the same
// body.is-compact header h1 transform:scale() rule in style.css. Scaling
// alone doesn't shrink the space the title reserves in the page (transform
// is purely visual, not layout), so a negative margin pulls that freed
// space closed — computed from the title's actual rendered height
// (h1.offsetHeight, which transform doesn't affect) rather than guessed,
// since the Tamil text's wrap/height varies by screen width.
// SCALE here must match the `scale(0.6)` in body.is-compact header h1.
const HEADER_TITLE_COMPACT_SCALE = 0.6;
function syncHeaderTitleCollapse() {
  const h1 = document.querySelector("header h1");
  if (!h1) return;
  const collapse = -(h1.offsetHeight * (1 - HEADER_TITLE_COMPACT_SCALE));
  document.documentElement.style.setProperty("--header-h1-margin-collapse", collapse + "px");
}
window.addEventListener("resize", syncHeaderTitleCollapse);
window.addEventListener("load", syncHeaderTitleCollapse);
if (document.fonts) document.fonts.ready.then(syncHeaderTitleCollapse);
syncHeaderTitleCollapse();

// HEART LOGIC — do not change without asking first.
// Roll Number is each person's permanent TOWN REGISTRY identification number
// (the members page represents the total population of the town, not just
// people tied to a function). It is distinct from S.No./member_no, which is
// just a registration-order number that can show gaps once a function's
// people-Type filter excludes some members. Roll Number stays fixed to the
// person, starts at 1001, and must never appear on a function's Ledger Sheet
// — only on the members directory page.
function computeNextRollNumber(peopleList) {
  const max = peopleList.reduce((m, p) => Math.max(m, p.roll_number || 0), 1000);
  return max + 1;
}

// Donors (the Others list, people.member_group = "others") have a Roll No. of their own: D1, D2, D3 ... It is stored as the number
// people.donor_no (unique, backups/donor-numbers.sql) and shown with a "D" in front. A தலைக்கட்டு member keeps roll_number (1001...),
// a donor never gets one, so the two series cannot clash.
const DONOR_PREFIX = "D";
function computeNextDonorNo(peopleList) {
  return peopleList.reduce((m, p) => Math.max(m, p.donor_no || 0), 0) + 1;
}
const rollText = (p) => p.roll_number ?? (p.donor_no ? DONOR_PREFIX + p.donor_no : "");   // what the Roll No. column shows

// Who already owns a name? (The database refuses repeats too: people_name_unique, people_name_en_unique in backups/donor-numbers.sql.
// This check only gives a friendlier, earlier message.) exceptId = the person being edited. A mobile number MAY be shared (owner's
// decision, 22 Nov: relatives often use one phone), so there is no mobile check.
// A Tamil name must be unique. A person with NO Tamil name (a donor with only an English name) is matched by the English name
// against others who also have no Tamil name.
// "Loose" names (26 Dec, owner request after "Warning: Heart Logic": a member is in ONE list, தலைக்கட்டு or Donors, never both). Two spellings that differ only by a
// Tamil title in front (திரு, திருமதி, செல்வி), dots, spaces, commas or dashes are the SAME name: "G.பாபுசிங்" and "G. பாபுசிங்", "R VELMURUGAN" and "R. VELMURUGAN".
// English titles (Mr, Ms) are NOT stripped: "MS" and "MR" are common initials, and cutting them could join two different people.
const LOOSE_TITLE = /^\s*(திருமதி|திரு|செல்வி)(\.\s*|\s+)/;   // a title is only a title when a dot or a space follows it ("திருநாவுக்கரசு" stays whole)
const looseName = (s) => String(s ?? "").toLowerCase().replace(LOOSE_TITLE, "").replace(/[\s.,\-–—]+/g, "");

function findNameOwner(peopleList, name, nameEn, exceptId = null) {
  const same = (a, b) => looseName(a) !== "" && looseName(a) === looseName(b);   // loose: see looseName above (the database's own check stays exact, this one is stricter)
  if (name && name.trim()) return peopleList.find((p) => p.id !== exceptId && same(p.name, name));
  if (nameEn && nameEn.trim()) return peopleList.find((p) => p.id !== exceptId && !(p.name ?? "").trim() && same(p.name_en, nameEn));
  return undefined;
}
// A new member or donor whose MOBILE or ENGLISH NAME is already used by somebody in the OTHER list (தலைக்கட்டு against Donors) gets a question first: the same
// person in both lists is the mistake this guards against, but relatives share a phone and names repeat, so it is a warning (OK = add anyway), not a block.
// Returns the sentence to ask, or "" when nobody in the other list matches. group = the list the new person is going into.
function otherListTwinQuestion(peopleList, { mobile, mobile2, nameEn, group }, exceptId = null) {
  const digits = (m) => String(m ?? "").replace(/\D/g, "").slice(-10);
  const mine = [mobile, mobile2].map(digits).filter((d) => d.length === 10);
  const englishKey = looseName(nameEn);
  const twin = peopleList.find((p) => p.id !== exceptId && memberGroupOf(p) !== group
    && ((englishKey && looseName(p.name_en) === englishKey) || [p.mobile, p.mobile2].map(digits).some((d) => d.length === 10 && mine.includes(d))));
  if (!twin) return "";
  const sameName = englishKey && looseName(twin.name_en) === englishKey;
  const where = memberGroupOf(twin) === "others" ? "Donors" : "தலைக்கட்டு";
  const who = `${twin.name || twin.name_en} (${where}, Roll No. ${rollText(twin) || "-"})`;
  return `${sameName ? "This English name" : "This mobile number"} is already used by ${who}.\n\nOne person must be in ONE list only. If this is the same person, press Cancel and use the existing row. If it is a different person (a relative on the same phone, or a namesake), press OK to add.`;
}
// The database's refusal, in plain words (it names the rule that was broken).
function personSaveError(error) {
  const msg = error.message || "";
  if (/people_name(_en)?_unique/.test(msg)) return "That name already belongs to another member.";
  return "Error: " + msg;
}

// S.No. is counted inside each family table on its own (member-order.js; the database keeps (member_group, family_group,
// member_no) unique), so the next one is the highest S.No. of the SAME list and table + 1. A new table (nobody in it yet)
// starts at 1. Roll Number above is NOT per table: only thalaikattu members get one (see below).
function computeNextMemberNo(peopleList, group = "thalaikattu", family = null) {
  const sameTable = (p) => memberGroupOf(p) === group && (p.family_group ?? null) === (family ?? null);
  const max = peopleList.filter(sameTable).reduce((m, p) => Math.max(m, p.member_no || 0), 0);
  return max + 1;
}

// HEART LOGIC — do not change without asking.
// nextMemberNo/nextRollNumber values computed from any in-memory `people`
// list can be stale if another admin (another tab, the other page) added
// someone since this list loaded. The DB unique constraint is the real
// backstop (schema.sql); on a 23505
// collision this refetches and retries. Same logic that members.js
// originally carried inline — hoisted here so app.js's add-new-row uses
// exactly the same path.
async function insertPersonRaceSafe(client, base, attemptsLeft = 3) {
  const { data: numberSource, error: fetchError } = await client
    .from("people")
    .select("*");   // not just the two number columns: member_group may not exist in an old database yet, and * never fails on that
  if (fetchError) return { data: null, error: fetchError };
  const memberNo = base.member_no ?? computeNextMemberNo(numberSource, memberGroupOf(base), base.family_group ?? null);
  // An "others" member is passed roll_number: null on purpose and it must STAY null (they have no Roll No.): only a missing
  // key means "give the next number".
  const rollNumber = "roll_number" in base ? base.roll_number : computeNextRollNumber(numberSource);
  const donorNo = memberGroupOf(base) === "others" ? { donor_no: computeNextDonorNo(numberSource) } : {};   // a donor's D-number

  const { data, error } = await client
    .from("people")
    .insert({ ...base, member_no: memberNo, roll_number: rollNumber, ...donorNo })
    .select()
    .single();
  // Retry only when a NUMBER collided (someone else took it a moment ago). A repeated name or mobile will not change by retrying.
  if (error && error.code === "23505" && /people_(roll_number|family_no|donor_no)_unique/.test(error.message) && attemptsLeft > 1) {
    return insertPersonRaceSafe(client, base, attemptsLeft - 1);
  }
  return { data, error };
}

// Global click-outside helper — commits an in-flight new-row / open-cell
// only when the user clicks on genuinely non-interactive page space, NOT
// when they click another input/button/select (those clicks are meant for
// their own actions and shouldn't accidentally trigger a save). Both
// pages' new-row commit-on-click-away used to fire on every click
// anywhere, which occasionally saved partially-filled rows when the user
// meant to click a filter or a pill.
function isInteractiveTarget(el) {
  return !!(el && el.closest && el.closest("input, select, button, a, textarea, label"));
}

// Sign the user out of Supabase Auth and reload — the auth state change
// listener in app.js/members.js will handle the visual gate/redirect, but
// reload guarantees no stale in-memory state (open cells, unsaved
// debounced timers) survives past a logout.
async function signOutAndReload(client) {
  forgetAccountsTab();   // the next login starts on the Overview again
  await client.auth.signOut();
  window.location.reload();
}

// The tab the Accounts page was on (owner request, 27 Dec): right after a login it opens on the Overview, and from then on every refresh opens the tab
// the clerk was last on. "" = nothing remembered yet = a fresh login. income.js setIncomeView writes it; app.js reads it once, when the page first loads.
// A login, a logout and a signed-out session (app.js) all forget it. The தலைக்கட்டு sheet (no tab open) is stored as "sheet".
const ACCOUNTS_TAB_KEY = "veeramathi.accountsTab";
const rememberAccountsTab = (view) => { try { localStorage.setItem(ACCOUNTS_TAB_KEY, view || "sheet"); } catch { /* private mode: nothing to remember with */ } };
const savedAccountsTab = () => { try { return localStorage.getItem(ACCOUNTS_TAB_KEY) || ""; } catch { return ""; } };
const forgetAccountsTab = () => { try { localStorage.removeItem(ACCOUNTS_TAB_KEY); } catch { /* nothing to forget */ } };

// Trailing-edge debounce — fn runs `wait` ms after the LAST call. Used
// by both pages for filter-input re-renders and members.js for the
// same-name-different-context requestRenderRows pattern.
function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

// ---------- Saving before the page goes away ----------
// A debounced save (SAVE_DEBOUNCE_MS) or a save-on-blur can still be waiting when the tab is closed, hidden or left.
// Each page registers one function that starts those saves right now (registerLeaveSaver); this file runs them when the
// tab is hidden or the page is going away. Every real network save is wrapped in trackedSave(), so we know when one is
// still in flight: then the browser's own "Leave site?" box keeps the page alive until it finishes.
let savesInFlight = 0;
const leaveSavers = [];

function trackedSave(request) {   // request = a Supabase query; calling .then() sends it at once (an await would wait a tick)
  savesInFlight++;
  const done = () => { savesInFlight--; };
  return request.then((result) => { done(); return result; }, (error) => { done(); throw error; });
}

// Resolves once no save is in flight (or after maxMs, so a dead network can never hold a screen back for good).
// A page that is about to READ what another page of this app just saved waits for this first.
function whenSavesDone(maxMs = 5000) {
  const started = Date.now();
  return new Promise((resolve) => {
    const check = () => (savesInFlight === 0 || Date.now() - started > maxMs ? resolve() : setTimeout(check, 40));
    check();
  });
}

function registerLeaveSaver(fn) {
  leaveSavers.push(fn);
}

function flushAllLeaveSavers() {
  leaveSavers.forEach((fn) => fn());
  return savesInFlight > 0;
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flushAllLeaveSavers();
});
window.addEventListener("pagehide", flushAllLeaveSavers);
window.addEventListener("beforeunload", (e) => {
  const saving = flushAllLeaveSavers();
  if (!saving && !(typeof saveFailureCount === "function" && saveFailureCount() > 0)) return;   // a save in flight, or one that failed and is not saved yet
  e.preventDefault();
  e.returnValue = "";   // the browser shows its generic "Leave site?" message
});

// The two name filter boxes (பெயர் and English Name) each search BOTH names, so a name can be found by typing it in Tamil or in English in either box (owner request
// 26 Dec). Used by the தலைக்கட்டு sheet, the Overview and Members; the line tabs do the same in line-filters.js (their rows are cells, not people).
// An empty box passes everybody. When both boxes have text, a person must match both.
function nameFilterHits(query, ...names) {
  const q = String(query ?? "").trim().toLowerCase();
  return !q || names.some((n) => String(n ?? "").toLowerCase().includes(q));
}
