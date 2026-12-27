// App shell: sign-in gate, the three sections (tabs), and the banner for load problems.
// The sections themselves live in overview.js, explore.js and admin.js.

// ---------- Sign-in gate (Supabase Auth) ----------
// The Dashboard has its own login (DASHBOARD_EMAIL in supabase-config.js; users type only the password), separate
// from the Accounts page's. The session lives under the dashboard's own storage key (core.js), so the two pages
// never share a sign-in. The database only lets a signed-in user read anything, which is why the old password-only
// gate (which never signed in) could not see any data.

// The password is asked again when the Dashboard loads more than 5 minutes after it was last typed. The time of the
// last password entry is kept next to the session; a load with no stamp (or a stamp from the future) counts as expired.
// An already-open tab is never locked mid-use: the rule is only checked when the page loads.
const UNLOCK_STAMP_KEY = "veeramathi-dashboard-unlocked-at";
const UNLOCK_WINDOW_MS = 5 * 60 * 1000;
let forgettingOldSession = false;   // true while the page itself signs out a too-old session (see below), so that sign-out must not reload the page
function typedPasswordRecently() {
  const age = Date.now() - Number(localStorage.getItem(UNLOCK_STAMP_KEY));
  return age >= 0 && age <= UNLOCK_WINDOW_MS;
}

$("gate-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = e.target.querySelector("button[type=submit]");
  submitBtn.disabled = true;   // no double-submits while signing in
  // (no text under the button any more: the dimmed button shows it is working, and a wrong password is shown inside the password box)
  const { error } = await client.auth.signInWithPassword({ email: DASHBOARD_EMAIL, password: $("gate-password").value });
  if (error) {
    submitBtn.disabled = false;
    blinkGateError(submitBtn, error.message || "Sign-in failed.");
    return;
  }
  localStorage.setItem(UNLOCK_STAMP_KEY, String(Date.now()));
  forgettingOldSession = false;
  await playGateSuccess(submitBtn);
  unlockApp({ slide: true });
});

// Gate motion (entrance.css; the same as the Accounts page). Wrong password: the button pulses red. Removing then re-adding the
// class (with a reflow between) restarts it on every failed try.
const GATE_ERROR_MS = 1600;     // a little longer than the 3 x 0.5s pulse in entrance.css
function blinkGateError(btn, message) {
  btn.classList.remove("gate-error");
  void btn.offsetWidth;
  btn.classList.add("gate-error");
  shakePasswordBox($("gate-password"), message);   // gate-motion.js: the password box shakes and says why for 1 second
  setTimeout(() => btn.classList.remove("gate-error"), GATE_ERROR_MS);
}

// Correct password: the label becomes "Success" and the button pulses green; the gate waits for that to be seen before it lifts.
// GATE_SUCCESS_MS = the 0.9s pulse plus a short hold.
const GATE_SUCCESS_MS = 1250;
function playGateSuccess(btn) {
  btn.dataset.label = btn.textContent;   // put back once the gate has left (unlockApp)
  btn.textContent = "Success";
  btn.classList.add("gate-success");
  coverPasswordBox(btn, $("gate-password"));   // gate-motion.js: the button slides onto the password box
  setStatus("gate-status", "", false);   // drop "Signing in..."
  return new Promise((resolve) => setTimeout(resolve, GATE_SUCCESS_MS));
}

// Landing animation (entrance.css). GATE_SLIDE_MS must match `#gate.gate-leaving` there; ENTER_LINGER_MS is just longer than the
// slowest staggered animation, so body.app-entering is removed only once all are done.
const GATE_SLIDE_MS = 650;
const ENTER_LINGER_MS = 2800;   // the last Overview block starts at 1.5s and takes 0.5s; the slowest chart ends near 2.3s
let landed = false;

// slide:true (a fresh sign-in) = the gate lifts like a curtain while the app animates in underneath; otherwise (an automatic
// unlock) the gate is just hidden.
let unlocked = false;
function unlockApp({ slide = false } = {}) {
  if (unlocked) return;
  unlocked = true;
  $("gate-password").value = "";   // don't leave the password sitting in the page
  const gate = $("gate");
  const submitBtn = $("gate-form").querySelector("button[type=submit]");
  if (slide) {
    gate.classList.add("gate-leaving");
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
  }
  // Must be set BEFORE #app is unhidden so the animations start on its first paint.
  document.body.classList.add("app-loading", "app-entering");
  $("app").classList.remove("hidden");
  showSection(location.hash.slice(1));
  refreshAll();
}

// The first load is over (done or failed): drop the skeleton so the sections show, and let the entrance finish before its class goes.
function endLanding() {
  document.body.classList.remove("app-loading");
  if (landed) return;
  landed = true;
  setTimeout(() => document.body.classList.remove("app-entering"), ENTER_LINGER_MS);
}

// The gate is born invisible (.gate-pending) and only fades in once we know there is no session to resume, so a returning visitor
// never sees it flash. The timeout is a failsafe so a slow or failed session check cannot leave a blank page.
const revealGate = () => {
  $("gate").classList.remove("gate-pending");
  $("gate-form").querySelector('button[type="submit"]').disabled = false;   // gate-early.js dims it until this script is ready
};
const gateFailsafe = setTimeout(revealGate, 2000);
client.auth.getSession().then(async ({ data }) => {
  clearTimeout(gateFailsafe);
  if (data.session && typedPasswordRecently()) {
    unlockApp();
    return;
  }
  if (data.session) {   // too long ago: forget this browser's sign-in. Done BEFORE the gate shows, and without the reload below, or the gate would slide in, the page reload, and it would slide in again
    forgettingOldSession = true;
    await client.auth.signOut({ scope: "local" });
  }
  revealGate();
}).catch(revealGate);
client.auth.onAuthStateChange((event) => {
  if (event !== "SIGNED_OUT" || forgettingOldSession) return;
  localStorage.removeItem(UNLOCK_STAMP_KEY);
  location.reload();
});

// ---------- Sections ----------

const SECTIONS = ["overview", "explore", "compare", "admin"];
const RENDERERS = { overview: renderOverview, explore: renderExplore, compare: renderFunctionCompare, admin: renderAdmin };
let currentSection = "overview";
let dataLoaded = false;

// Charts need a visible canvas to size themselves, so a section is rendered when it is shown (and after a reload).
function renderSection(name) {
  if (!dataLoaded) return;
  RENDERERS[name]();
  syncSwipeHints();   // widgets.js
}

// Tab slide (entrance.css): the new section comes in from the side of the tab pressed, so a tab to the RIGHT of the current one
// slides in from the right. Not before the first data has landed (nothing to slide yet), not when the same tab is shown again.
const SLIDE_MS = 600;   // a little longer than the 0.5s CSS animation, so the class is gone before the next one
let slideTimer = null;
function playTabSlide(dir) {
  const cls = document.body.classList;
  cls.remove("tab-slide-left", "tab-slide-right");
  void document.body.offsetWidth;   // restart-safe: the same direction can play twice in a row
  cls.add(dir === "right" ? "tab-slide-right" : "tab-slide-left");
  clearTimeout(slideTimer);
  slideTimer = setTimeout(() => cls.remove("tab-slide-left", "tab-slide-right"), SLIDE_MS);
}

// On a phone the tab pill swipes sideways (style.css): bring the chosen tab fully on screen, so choosing Admin by link (#admin) or tapping a half-hidden tab never
// leaves it out of sight. Nothing happens where the pill does not scroll (tablet, laptop).
function keepTabInView() {
  const row = document.querySelector(".tabs-inner"), on = $("tab-" + currentSection);
  if (!row || !on) return;
  const r = row.getBoundingClientRect(), t = on.getBoundingClientRect(), MARGIN = 8;
  if (t.left < r.left + MARGIN) row.scrollBy({ left: t.left - r.left - MARGIN, behavior: "smooth" });
  else if (t.right > r.right - MARGIN) row.scrollBy({ left: t.right - r.right + MARGIN, behavior: "smooth" });
}

function showSection(name) {
  const next = SECTIONS.includes(name) ? name : "overview";
  const slideDir = dataLoaded && next !== currentSection ? (SECTIONS.indexOf(next) > SECTIONS.indexOf(currentSection) ? "right" : "left") : null;
  currentSection = next;
  SECTIONS.forEach((s) => {
    $("section-" + s).classList.toggle("hidden", s !== currentSection);
    $("tab-" + s).setAttribute("aria-selected", String(s === currentSection));
  });
  keepTabInView();
  // replaceState keeps the URL shareable (#explore) without making the browser jump or pile up history entries.
  if (location.hash !== "#" + currentSection) history.replaceState(null, "", "#" + currentSection);
  renderSection(currentSection);
  if (slideDir) {
    playTabSlide(slideDir);
    countUpNumbers($("section-" + currentSection));
  }
}

document.querySelector(".tabs").addEventListener("click", (e) => {
  const tab = e.target.closest("[data-section]");
  if (tab) showSection(tab.dataset.section);
});
window.addEventListener("hashchange", () => showSection(location.hash.slice(1)));

// Reload everything from the database, then redraw the section on screen. Only one load runs at a time: a call that
// arrives while one is running waits for it and then loads once more, so an older answer can never land after a newer
// one (for example a refresh on returning to the tab overlapping an admin save).
let refreshing = null;
let refreshAgain = false;
let lastLoadedAt = 0;
function refreshAll() {
  if (refreshing) {
    refreshAgain = true;
    return refreshing;
  }
  refreshing = (async () => {
    do {
      refreshAgain = false;
      const problems = await loadAll();
      dataLoaded = true;
      lastLoadedAt = Date.now();
      const firstDraw = !landed;
      endLanding();   // before the draw: a chart cannot be sized inside a hidden section
      const banner = $("data-banner");
      banner.textContent = problems.join(" ");
      banner.classList.toggle("hidden", problems.length === 0);
      renderSection(currentSection);
      if (firstDraw) countUpNumbers($("section-" + currentSection));   // widgets.js: the landing's numbers run up from 0
    } while (refreshAgain);
  })().finally(() => { refreshing = null; endLanding(); });   // endLanding again: a failed first load must not leave the skeleton up
  return refreshing;
}

// Other people save payments on the Accounts page while this page sits open, so coming back to the tab after a while
// loads fresh numbers. Not on the Admin tab: its list is redrawn by a load, which would wipe an amount being typed
// (Admin saves refresh by themselves).
const STALE_AFTER_MS = 30 * 1000;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !dataLoaded || currentSection === "admin") return;
  if (Date.now() - lastLoadedAt > STALE_AFTER_MS) refreshAll();
});
