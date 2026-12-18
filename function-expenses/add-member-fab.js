// The round + button at the bottom right of the Accounts page, just above the footer banner (add-member-fab.css). It shows on every tab (pure CSS). A click
// opens a small menu right above the +, with two links: தலைக்கட்டு and Donors. A click on one opens the add-member popup (add-member-popup.js) on this page.
// The links keep their old address (the Members page with that list ready to add to, add-member-arrive.js) for a click with Ctrl, Cmd or Shift, a middle
// click, and a browser where the popup script did not load.
// The menu closes on a click anywhere else (a tab click too), on Esc, and on a second click of the +.

const addFab = document.getElementById("add-member-fab");
const addMenu = document.getElementById("add-member-menu");

function setAddMenu(open) {
  addMenu.classList.toggle("open", open);
  addFab.classList.toggle("open", open);
  addFab.setAttribute("aria-expanded", String(open));
}

addFab.addEventListener("click", () => {
  const open = !addMenu.classList.contains("open");
  setAddMenu(open);
  if (open) addMenu.querySelector("a").focus();
});
addMenu.addEventListener("click", (e) => {
  const link = e.target.closest("a[data-add]");
  if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || typeof openAddMemberPopup !== "function") return;   // the plain link takes over
  e.preventDefault();
  setAddMenu(false);
  openAddMemberPopup(link.dataset.add);
});
document.addEventListener("click", (e) => { if (!e.target.closest("#add-member-fab, #add-member-menu")) setAddMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && addMenu.classList.contains("open")) { setAddMenu(false); addFab.focus(); }
});
