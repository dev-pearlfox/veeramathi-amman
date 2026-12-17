// A tap on a cell of the Accounts tables focuses its text box on a phone (touch-scroll.css makes an unfocused box ignore touches, so a swipe scrolls the
// table). The caret goes to the end, so a number or a name is added to, as a finger on the box would have done with a short value. Taps on a button, a
// tick, a link, a list or a box that is already there are left alone. Same phone width as the CSS.
const touchScrollPhone = window.matchMedia("(max-width: 600px)");

document.addEventListener("click", (e) => {
  if (!touchScrollPhone.matches) return;
  const cell = e.target.closest("#sheet-body td, #income-body td");
  if (!cell || e.target.closest("input, select, textarea, button, a, label")) return;
  const box = cell.querySelector('input[type="text"]:not(:disabled):not([readonly])');
  if (!box) return;
  box.focus();
  box.setSelectionRange(box.value.length, box.value.length);
});
