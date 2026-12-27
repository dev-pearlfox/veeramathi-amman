// The வரவு tabs as ONE dropdown button on phones and tablets (owner decision, Heart Logic permission given). Styles: tabs-menu.css.
//
// The markup is the same on every screen: the existing tab buttons are wrapped, with a trigger button in front of them.
// tabs-menu.css decides what is seen. Wider than 1024px (a tablet, sideways, is the widest that gets the dropdown) the wrapper dissolves (display: contents), the trigger is hidden and the pills
// are exactly as before. On a phone the trigger shows the name of the open tab and the pills float in a panel over the page (position:
// absolute, so the pinned header never grows: Heart Logic).
//
// The title block is redrawn on every save, so the open/closed state is not kept anywhere: a redraw simply closes the menu. The click
// listener is on `document` for the same reason (a listener on the button would be lost).
//
// Hooks: app.js updateSheetTitle() wraps the buttons with tabsMenuHtml(); income.js syncIncomeView() and absent.js refreshHeadCount()
// call syncTabsMenuLabel(). Loaded after tab-manage.js, before app.js.

const TABS_OPEN_CLASS = "tabs-open";

const tabsMenuHtml = (tabsHtml) =>
  `<div class="tabs-menu-wrap">` +
    `<button type="button" class="members-toggle tabs-menu-btn" aria-haspopup="true" aria-expanded="false"></button>` +
    `<div class="tabs-menu">${tabsHtml}</div>` +
  `</div>`;

// The trigger copies the name (and the highlight) of the open tab. With nothing open (the members sheet is collapsed) it shows
// தலைக்கட்டு, without the highlight. The தலைக்கட்டு name carries the head count, which absent.js changes without redrawing the title.
// The செலவு copy inside the dropdown exists on every screen but is only shown on a phone (PHONE_QUERY = tabs-menu.css), so elsewhere it must not
// count as "the open tab" (the trigger would then say செலவு on a tablet, where செலவு is its own pill beside the dropdown).
const PHONE_QUERY = window.matchMedia("(max-width: 600px)");
function syncTabsMenuLabel() {
  const trigger = document.querySelector(".tabs-menu-btn");
  if (!trigger) return;
  const open = [...document.querySelectorAll(".tabs-menu .members-toggle.active")].find((b) => PHONE_QUERY.matches || !b.classList.contains("expense-in-menu"));
  const shown = open ?? document.getElementById("toggle-members-btn") ?? document.querySelector(".tabs-menu .members-toggle");
  trigger.textContent = shown?.textContent ?? "";
  trigger.classList.toggle("active", !!open);
}

PHONE_QUERY.addEventListener("change", syncTabsMenuLabel);   // turning a tablet or phone round

function setTabsMenuOpen(wrap, open) {
  wrap.classList.toggle(TABS_OPEN_CLASS, open);
  wrap.querySelector(".tabs-menu-btn").setAttribute("aria-expanded", String(open));
}

// A tap on the trigger toggles the menu; a tap on a tab (the real handlers switch the table) or anywhere else closes it.
document.addEventListener("click", (e) => {
  const wrap = document.querySelector(".tabs-menu-wrap");
  if (!wrap) return;
  const onTrigger = !!e.target.closest(".tabs-menu-btn");
  setTabsMenuOpen(wrap, onTrigger && !wrap.classList.contains(TABS_OPEN_CLASS));
});

document.addEventListener("keydown", (e) => {
  const wrap = document.querySelector(".tabs-menu-wrap");
  if (e.key === "Escape" && wrap) setTabsMenuOpen(wrap, false);
});
