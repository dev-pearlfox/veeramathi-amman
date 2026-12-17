// Tab slide: when another tab is picked, the new table slides in from the side the button is on.
//   - a button to the RIGHT of the active one  -> the table comes in from the right
//   - a button to the LEFT of the active one   -> the table comes in from the left
// Applies to the function pills (2026 / 2027) and the title-row buttons (members, வரவு tabs, செலவு).
//
// Why a separate listener and not code inside app.js / income.js: those handlers already do the real work (switching, loading);
// this only needs to know "which way did the user move", so it watches the click first (capture phase, BEFORE the handlers change
// which button is .active), then plays the CSS in entrance.css (body.tab-slide-left / body.tab-slide-right).
(function () {
  const SLIDE_MS = 600;           // a little longer than the CSS animation (0.5s), so the class is gone before the next one
  const PENDING_MS = 1500;        // how long a function switch may wait for its data before we give up on sliding
  // The title row also holds two buttons that are NOT tabs (Print / save as PDF, and the receipt-settings gear pill). They share the
  // .members-toggle class for their looks, so they are left out here by name: clicking them must not slide the table. Same for the phone's
  // dropdown button (tabs-menu.js): it only opens the menu; the tabs inside it are the real tabs.
  const TAB = ".members-toggle:not(.print-btn):not(.settings-pill):not(.tabs-menu-btn)";
  let clearTimer = null;
  let pendingDir = null;
  let pendingTimer = null;

  // Restart-safe: removing the classes and forcing a reflow lets the same direction play twice in a row.
  function play(dir) {
    const cls = document.body.classList;
    // A slide that plays now replaces any slide still waiting for its data (the user moved on): drop that wait and its dimming.
    pendingDir = null;
    clearTimeout(pendingTimer);
    cls.remove("tab-pending");
    cls.remove("tab-slide-left", "tab-slide-right");
    void document.body.offsetWidth;
    cls.add(dir === "right" ? "tab-slide-right" : "tab-slide-left");
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => cls.remove("tab-slide-left", "tab-slide-right"), SLIDE_MS);
  }

  // A slide that has to wait for its data (a function switch, or a வரவு / செலவு table that is being fetched). While it waits the
  // old members table is dimmed (body.tab-pending, entrance.css) so the tap visibly did something. Gives up after PENDING_MS
  // (a failed fetch must not leave the table dimmed).
  function waitThenSlide(dir) {
    pendingDir = dir;
    document.body.classList.add("tab-pending");
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { pendingDir = null; document.body.classList.remove("tab-pending"); }, PENDING_MS);
  }

  // "right" = the destination is to the right of where we were, so the new table enters from the right.
  function directionBetween(buttons, from, to) {
    return buttons.indexOf(to) > buttons.indexOf(from) ? "right" : "left";
  }

  // Title row: only the TAB buttons are tabs (members, வரவு kinds, funds, செலவு), not Print or the gear pill. Clicking the ACTIVE income tab again
  // closes it and goes back to members (income.js), so that button's destination is the members button.
  // Clicking the active members button just collapses the sheet: no tab change, no slide.
  document.getElementById("sheet-title").addEventListener("click", (e) => {
    const buttons = [...document.querySelectorAll(`#sheet-title ${TAB}`)];
    const clicked = e.target.closest(TAB);
    const from = buttons.find((b) => b.classList.contains("active"));
    if (!clicked || !from) return;
    const membersBtn = document.getElementById("toggle-members-btn");
    const to = clicked === from ? membersBtn : clicked;
    if (!to || to === from) return;
    const dir = directionBetween(buttons, from, to);
    // After the click handlers have shown the new table. If its rows are still being fetched (income.js sets body.income-loading),
    // sliding now would slide in a skeleton and then pop the rows in: wait for the real table instead.
    setTimeout(() => (document.body.classList.contains("income-loading") ? waitThenSlide(dir) : play(dir)), 0);
  }, true);

  // Function pills: the new function's rows arrive after a fetch, so wait for the table body to be redrawn, then slide once.
  document.getElementById("function-pills").addEventListener("click", (e) => {
    const buttons = [...document.querySelectorAll("#function-pills button[data-function]")];
    const clicked = e.target.closest("button[data-function]");
    const from = buttons.find((b) => b.classList.contains("active"));
    if (!clicked || !from || clicked === from) return;
    waitThenSlide(directionBetween(buttons, from, clicked));
  }, true);

  // The members table (#sheet-body) or an income / செலவு table (#income-body) was redrawn: that is the moment to slide.
  // Two redraws must NOT use up the wait: one of a table that is hidden (the members rows are redrawn behind an open வரவு tab), and
  // the empty first render of a table that is still loading. Only the finished, visible table counts.
  const redrawn = new MutationObserver((records) => {
    if (!pendingDir || document.body.classList.contains("income-loading")) return;
    if (!records.some((r) => r.target.offsetParent !== null)) return;
    const dir = pendingDir;
    play(dir);
  });
  ["sheet-body", "income-body"].forEach((id) => redrawn.observe(document.getElementById(id), { childList: true }));
})();
