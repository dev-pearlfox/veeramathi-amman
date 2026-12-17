// The round + button at the bottom right of the Accounts page, just above the footer banner (add-member-fab.css). It shows on the
// All and தலைக்கட்டு tabs only (pure CSS, from body.view-income / body.view-all). A click opens a small menu right above the +, with
// two links: தலைக்கட்டு and Donors. Each link opens the Members page with that list ready to add to (add-member-arrive.js).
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
document.addEventListener("click", (e) => { if (!e.target.closest("#add-member-fab, #add-member-menu")) setAddMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && addMenu.classList.contains("open")) { setAddMenu(false); addFab.focus(); }
});
