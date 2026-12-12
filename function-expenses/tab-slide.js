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
  let clearTimer = null;
  let pendingDir = null;
  let pendingTimer = null;

  // Restart-safe: removing the classes and forcing a reflow lets the same direction play twice in a row.
  function play(dir) {
    const cls = document.body.classList;
    cls.remove("tab-slide-left", "tab-slide-right");
    void document.body.offsetWidth;
    cls.add(dir === "right" ? "tab-slide-right" : "tab-slide-left");
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => cls.remove("tab-slide-left", "tab-slide-right"), SLIDE_MS);
  }

  // "right" = the destination is to the right of where we were, so the new table enters from the right.
  function directionBetween(buttons, from, to) {
    return buttons.indexOf(to) > buttons.indexOf(from) ? "right" : "left";
  }

  // Title row: only .members-toggle buttons are tabs (members, வரவு kinds, funds, செலவு). Clicking the ACTIVE income tab again
  // closes it and goes back to members (income.js), so that button's destination is the members button.
  // Clicking the active members button just collapses the sheet: no tab change, no slide.
  document.getElementById("sheet-title").addEventListener("click", (e) => {
    const buttons = [...document.querySelectorAll("#sheet-title .members-toggle")];
    const clicked = e.target.closest(".members-toggle");
    const from = buttons.find((b) => b.classList.contains("active"));
    if (!clicked || !from) return;
    const membersBtn = document.getElementById("toggle-members-btn");
    const to = clicked === from ? membersBtn : clicked;
    if (!to || to === from) return;
    const dir = directionBetween(buttons, from, to);
    setTimeout(() => play(dir), 0);   // after the click handlers have shown the new table
  }, true);

  // Function pills: the new function's rows arrive after a fetch, so wait for the table body to be redrawn, then slide once.
  document.getElementById("function-pills").addEventListener("click", (e) => {
    const buttons = [...document.querySelectorAll("#function-pills button[data-function]")];
    const clicked = e.target.closest("button[data-function]");
    const from = buttons.find((b) => b.classList.contains("active"));
    if (!clicked || !from || clicked === from) return;
    pendingDir = directionBetween(buttons, from, clicked);
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { pendingDir = null; }, PENDING_MS);
  }, true);

  // The members table (#sheet-body) or an income / செலவு table (#income-body) was redrawn: that is the moment to slide.
  const redrawn = new MutationObserver(() => {
    if (!pendingDir) return;
    const dir = pendingDir;
    pendingDir = null;
    clearTimeout(pendingTimer);
    play(dir);
  });
  ["sheet-body", "income-body"].forEach((id) => redrawn.observe(document.getElementById(id), { childList: true }));
})();
