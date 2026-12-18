// The round + button at the bottom right of the Accounts page, just above the footer banner (add-member-fab.css). It shows on every tab (pure CSS). A click
// opens a small menu right above the +, with two buttons: தலைக்கட்டு and Donors. A click on one opens the add-member popup (add-member-popup.js) on this page.
// (The old way, links to members.html?add=..., was removed 29 Dec at the owner's request.)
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
  if (open) addMenu.querySelector("[data-add]").focus();
});
addMenu.addEventListener("click", (e) => {
  const item = e.target.closest("[data-add]");
  if (!item) return;
  setAddMenu(false);
  openAddMemberPopup(item.dataset.add);
});
document.addEventListener("click", (e) => { if (!e.target.closest("#add-member-fab, #add-member-menu")) setAddMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && addMenu.classList.contains("open")) { setAddMenu(false); addFab.focus(); }
});
