// The last column of the Ledger Sheet (and of the Overview): one small pen button per row, the EDIT button (owner request 26 Dec, it was the notes icon).
// It opens the Edit popup (edit-member-popup.js): the person's details and the row's note in one place. The pen is faded while the row has no note and
// bright (orange) once it has one; hovering it shows the note.
//
// The note itself still lives in the row's hidden <input class="f-paid"> (app.js renders it; rowValues()/saveRow() read it and store it in
// ledger_entries.paid exactly as before). app.js and all-view.js call noteButton() while drawing the rows.

const EDIT_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path class="edit-pen" d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`;

const noteButton = (note, who) =>
  `<button type="button" class="note-btn${note ? " has-note" : ""}" title="${escapeHtml(note ? `Edit - note: ${note}` : "Edit")}" aria-label="Edit ${escapeHtml(who)}">${EDIT_ICON_SVG}</button>`;

// The column title is just the pen (the word stays as screen-reader / print text in index.html).
document.querySelector(".note-th").insertAdjacentHTML("afterbegin", EDIT_ICON_SVG);

// The Overview (all-view.js) draws the same button in its rows, which sit in #income-body.
["sheet-body", "income-body"].forEach((id) => document.getElementById(id).addEventListener("click", (e) => {
  const button = e.target.closest(".note-btn");
  if (button) openEditMemberPopup(button);   // edit-member-popup.js
}));
