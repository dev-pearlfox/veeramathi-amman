// The tab list inside the Add Function popup (admin.js). It shows the tabs the new function will start with, one below the other and one
// after another. Each tab has a - at its right edge: pressing it switches the tab off (the row dims and the button turns into +), pressing +
// switches it on again. "+ New tab" adds a tab of your own. Nothing is saved while the popup is open; admin.js reads the result after Confirm.
//
//  - All and செலவு are fixed (no button). தலைக்கட்டு has the button too: switched off, the function has no head-tax tab and its head-tax money is not
//    counted (key HEAD_TAX_KEY, income-categories.js; the Accounts page: function-expenses/tab-manage.js; the totals: data.js).
//  - A standard வரவு tab (INCOME_KINDS, income-categories.js) switched off here is stored in functions.hidden_income_kinds (the column the
//    Accounts page uses too, function-expenses/tab-manage.js; supabase/migrate-hidden-tabs.sql). Until that SQL is run the column does not
//    exist, so these buttons are shown greyed out (hiddenKindsColumnExists) instead of promising something that cannot be saved.
//  - A new tab becomes a Fund Collection (fund_collections), like "+ New tab" on the Accounts page. Its name is typed in a second popup.
//    A custom tab switched off is simply not created.

const HIDDEN_KINDS_COLUMN = "hidden_income_kinds";   // same name as in function-expenses/tab-manage.js (two sites, no shared bundle)
// The tabs come in one by one: the first waits for the popup to finish opening (0.2s), then each follows the one before.
const TAB_FIRST_DELAY_MS = 250;
const TAB_STEP_MS = 130;
const FIXED_TABS_BEFORE = ["Overview"];   // the Accounts page tab that was called "All" (function-expenses/all-view.js)
const HEAD_TAX_LABEL = "தலைக்கட்டு";
const FIXED_TABS_AFTER = ["செலவு"];

let hiddenColumnSupported = null;   // null = not asked yet
async function hiddenKindsColumnExists() {
  if (hiddenColumnSupported === null) {
    const { error } = await client.from("functions").select(HIDDEN_KINDS_COLUMN).limit(1);
    hiddenColumnSupported = !error;
  }
  return hiddenColumnSupported;
}

// canCloseStandard: false while the SQL is not run (the standard rows then show a greyed-out - button).
function createTabsPicker(canCloseStandard) {
  const offStandard = new Set();   // keys of the standard tabs switched off
  const customTabs = [];           // { title, off } in the order they were added
  let row = null;
  let headNote = null;   // shown while தலைக்கட்டு is switched off

  const node = (tag, className, text) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const fixedRow = (label) => node("div", "ntab ntab-fixed", label);

  // One tab: its name, and a button at the right edge that shows - while the tab is on and + while it is off.
  function tabRow(id, label, isOff, enabled, toggle) {
    const tab = node("div", "ntab" + (isOff ? " ntab-off" : ""));
    tab.append(node("span", "ntab-label", label));
    const button = node("button", "ntab-toggle", isOff ? "+" : "\u2212");   // U+2212 is a true minus sign
    button.type = "button";
    button.dataset.tab = id;
    button.disabled = !enabled;
    button.setAttribute("aria-label", `${isOff ? "Switch on" : "Switch off"} the ${label} tab`);
    button.title = enabled ? (isOff ? "Switch this tab on again" : "Switch this tab off") : "Needs migrate-hidden-tabs.sql to be run first";
    button.addEventListener("click", () => { toggle(); render(false); row.querySelector(`[data-tab="${id}"]`)?.focus(); });
    tab.append(button);
    return tab;
  }

  async function addTab() {
    const taken = [...INCOME_KINDS.map((k) => k.label), ...customTabs.map((t) => t.title)].map((l) => l.trim().toLowerCase());   // switched-off ones count: they can be switched on again
    const answer = await askDialog({
      title: "Add a new tab",
      message: "It gets the same table as நன்கொடை. Its money is kept apart from the function's வரவு, like a Fund Collection.",
      input: { label: "Tab name", placeholder: "e.g. Land Purchase", maxlength: 80,
        validate: (v) => (!v ? "Type a name for the tab." : taken.includes(v.toLowerCase()) ? "This function already has a tab with that name." : "") },
      okText: "Add tab", cancelText: "Cancel",
    });
    if (!answer) return;
    customTabs.push({ title: answer.value, off: false });
    render(true);
  }

  // animate: the rows slide in one after another (new-function-tabs.css); switching a tab on or off just redraws.
  function render(animate) {
    const add = node("button", "ntab ntab-add", "+ New tab");
    add.type = "button";
    add.addEventListener("click", addTab);
    row.replaceChildren(
      ...FIXED_TABS_BEFORE.map(fixedRow),
      ...[{ key: HEAD_TAX_KEY, label: HEAD_TAX_LABEL }, ...INCOME_KINDS].map((k) => tabRow(k.key, k.label, offStandard.has(k.key), canCloseStandard,
        () => (offStandard.has(k.key) ? offStandard.delete(k.key) : offStandard.add(k.key)))),
      ...customTabs.map((t, i) => tabRow("custom-" + i, t.title, t.off, true, () => { t.off = !t.off; })),
      add,
      ...FIXED_TABS_AFTER.map(fixedRow),
    );
    if (headNote) headNote.hidden = !offStandard.has(HEAD_TAX_KEY);
    row.classList.toggle("ntab-pop", animate);
    if (animate) [...row.children].forEach((tab, i) => tab.style.setProperty("--tab-delay", `${TAB_FIRST_DELAY_MS + i * TAB_STEP_MS}ms`));
  }

  return {
    mount(block) {   // the `extra` callback of askDialog
      block.append(node("p", "ntab-heading", "Tabs of this function"));
      row = node("div", "ntab-row");
      block.append(row);
      headNote = node("p", "ntab-hint", "தலைக்கட்டு is off: this function has no head-tax tab and its head-tax money is not counted in the totals.");
      block.append(headNote);
      if (!canCloseStandard) block.append(node("p", "ntab-hint", "The - buttons on the standard tabs work after migrate-hidden-tabs.sql is run in Supabase."));
      render(true);
    },
    closedKeys: () => [...offStandard],
    customTitles: () => customTabs.filter((t) => !t.off).map((t) => t.title),
  };
}
