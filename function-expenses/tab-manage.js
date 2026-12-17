// Which வரவு tabs a function has, and how they appear on the Accounts page (the tab row under the function's title). Styles: tab-manage.css.
//
// There is NO closing or adding of tabs on this page any more (owner decision, 14 Dec): no x on a tab, no "+ New tab". A function's tabs are chosen
// on the Dashboard (new-function-tabs.js, Fund Collections), and this page only shows the result:
//  - A STANDARD tab (INCOME_KINDS: உண்டியல், நன்கொடை ...) switched off for a function is listed in functions.hidden_income_kinds
//    (supabase/migrate-hidden-tabs.sql, written by the Dashboard's new-function popup). It is simply not shown here (visibleIncomeKinds).
//  - A CUSTOM tab (a fund collection, income-categories.js fundKind) is a row of fund_collections and is shown after the standard ones.
//  - All and செலவு are always there. தலைக்கட்டு is there unless it was switched off in the same popup (HEAD_TAX_KEY in the same list,
//    income-categories.js): then the tab is not drawn, the page opens on All (income.js syncIncomeView) and the All tab has no தலைக்கட்டு வரி column.
//
// Hooks in income.js: incomeButtonsHtml() skips hidden tabs, syncIncomeView() leaves a tab that is hidden and calls playTabsEntrance().
// Loaded after income.js, before app.js.

const HIDDEN_KINDS_COLUMN = "hidden_income_kinds";
const TABS_POP_STEP_MS = 70;      // delay between one tab and the next when they pop in
const TABS_POP_TOTAL_MS = 1600;   // the class that starts the pop-in is removed after this (tab-manage.css keeps the animation short)

const functionById = (functionId) => functionsList.find((f) => f.id === functionId);
const hiddenKindsOf = (functionId) => functionById(functionId)?.[HIDDEN_KINDS_COLUMN] ?? [];
const headTaxOff = (functionId) => hiddenKindsOf(functionId).includes(HEAD_TAX_KEY);
const visibleIncomeKinds = (functionId) => INCOME_KINDS.filter((k) => !hiddenKindsOf(functionId).includes(k.key));

// ---------- Tabs popping in one after another ----------
// Only when a function is shown for the first time or picked: the title row is rebuilt on every save, and replaying the
// entrance each time would flicker. The animation is opacity + translate only (tab-manage.css), so it never changes the header's size.
let tabsShownFor = null;
let tabsPopTimer = null;
function playTabsEntrance() {
  const row = document.querySelector(".title-actions");
  if (!row) return;
  if (tabsShownFor === selectedFunctionId) return;
  tabsShownFor = selectedFunctionId;
  // The tabs sit inside the tabs-menu.js wrapper (it dissolves on wide screens), so they are matched through it.
  row.querySelectorAll(":scope > .title-group > :not(.title-group-label), :scope .tabs-menu > *, :scope > .members-toggle").forEach((tab, i) => {
    tab.style.setProperty("--tab-delay", `${i * TABS_POP_STEP_MS}ms`);
  });
  row.classList.add("tabs-pop");
  clearTimeout(tabsPopTimer);
  tabsPopTimer = setTimeout(() => row.classList.remove("tabs-pop"), TABS_POP_TOTAL_MS);
}
