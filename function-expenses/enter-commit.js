// Enter finishes a cell, exactly like clicking outside it (owner, 14 Dec): the cursor leaves the box, so what was typed is saved and a money box locks again
// (money-guard.js). It only blurs: every save already happens on typing / leaving, nothing here saves by itself.
// Left alone on purpose: the filter boxes (they are in the table header, not a body), tick boxes and buttons, read-only cells, notes (a textarea: Enter stays a
// new line), an Enter another script already used (the name list picking a highlighted name sets defaultPrevented), and an Enter that is only confirming
// a Tamil word being typed (isComposing).
// Loaded after name-suggest.js. The Members page does the same in members.js.

document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
  const box = e.target;
  if (!box.matches?.("table.sheet tbody input:not([type=checkbox]):not([type=hidden]):not([readonly])")) return;
  e.preventDefault();
  box.blur();
});
