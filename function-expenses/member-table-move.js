// The T column of the Members page (27 Dec, owner request): while the தலைக்கட்டு list is unlocked, every member has a dropdown with the tables
// that exist (T1, T2 ...). Picking another table moves the member there, at once, like every other cell saves when you leave it.
// Owner's rules for a move: the member goes to the END of the new table (next S.No.), the old table is renumbered to close the gap (the members
// under them move up one S.No.), the Roll No. never changes (it is the person's permanent ID), and the Cancel (x) button moves everybody back to
// where they were, S.No. included. Only existing tables are offered; a new table is still started from the "New table" row at the bottom.
//
// This file only DEFINES things (no code runs while it loads): members.js calls tCell/tableColumns/syncStripSpans while it draws, and
// attachTableMove() once. It is loaded BEFORE members.js and uses members.js's globals (allPeople, client, $, setStatus, renderRows ...) only
// when called, which is always after members.js has loaded.
//
// Moving writes S.No. numbers one member at a time, in an order in which two members never share a number at any moment (the database refuses
// that: people_family_no_unique, see shared.js), so a connection that drops half-way leaves the tables valid, at worst with a gap in the numbers.
// After any failure the page reloads from the database, which is then the truth.

// 11 columns while editing the தலைக்கட்டு list (T is drawn), 10 otherwise: the orange table bars span exactly the drawn columns
// (a colspan wider than the table would add a phantom column). members-t-column.css draws T under the same two conditions.
const tableColumns = () => (document.body.classList.contains("editing") && !document.body.classList.contains("group-others") ? 11 : 10);

// The bars already on screen follow the lock (members.js setMasterLocked); renderRows/renderAddRows give new bars the right span themselves.
function syncStripSpans() {
  document.querySelectorAll("#members-body .family-strip td, #members-body .new-table-strip td").forEach((td) => { td.colSpan = tableColumns(); });
}

// The T cell of one member's row. `tables` = the table numbers that exist. Donors have no table: an empty cell (it is never drawn for them).
function tCell(p, tables) {
  if (p.family_group == null) return `<td class="col-t print-skip"></td>`;
  const options = tables.map((n) => `<option value="${n}"${n === p.family_group ? " selected" : ""}>T${n}</option>`).join("");
  return `<td class="col-t print-skip"><select class="t-select" ${ariaLabelAttr("Table", displayName(p))}>${options}</select></td>`;
}

// ---------- The moves ----------
// This unlocked session's moves, newest last, so Cancel (x) can put every member back exactly where they were. Cleared when the page is unlocked.
const moveLog = [];   // { id, fromFamily, fromNo, toFamily, toNo }
const resetMoveLog = () => { moveLog.length = 0; };
const movedMemberIds = () => new Set(moveLog.map((m) => m.id));
let movingTable = false;   // one move at a time: the next one starts from the numbers this one leaves

const inTable = (p, family) => memberGroupOf(p) === "thalaikattu" && p.family_group === family;

// One S.No./table change: saved (like every other cell, through trackedSave) and copied into allPeople. Throws the database's error.
async function saveNumbers(person, values) {
  const { error } = await trackedSave(client.from("people").update(values).eq("id", person.id));
  if (error) throw error;
  Object.assign(person, values);
}

// Puts `person` in table `toFamily` with S.No. `toNo`, and leaves both tables numbered 1, 2, 3 ... without a gap or a repeat:
//   1. room is made at the target: those from toNo on move up one, the LAST first (nobody shares a number for a moment);
//   2. the member takes the number (their old table and number are free the moment they leave);
//   3. the gap they left is closed: those below move up one, the FIRST first (the freed number is the one that gets taken).
// A normal move uses toNo = the end of the table, so step 1 has nobody to move. Undoing a move is the same call with the old table and number.
async function placeInTable(person, toFamily, toNo) {
  const fromFamily = person.family_group, fromNo = person.member_no;
  const others = (family) => allPeople.filter((p) => p.id !== person.id && inTable(p, family));
  for (const p of others(toFamily).filter((p) => p.member_no >= toNo).sort((a, b) => b.member_no - a.member_no)) await saveNumbers(p, { member_no: p.member_no + 1 });
  await saveNumbers(person, { family_group: toFamily, member_no: toNo });
  for (const p of others(fromFamily).filter((p) => p.member_no > fromNo).sort((a, b) => a.member_no - b.member_no)) await saveNumbers(p, { member_no: p.member_no - 1 });
  allPeople.sort(compareMembers);   // the page draws allPeople in this order (members.js loadMembers)
}

async function moveToTable(person, toFamily) {
  const move = { id: person.id, fromFamily: person.family_group, fromNo: person.member_no, toFamily, toNo: computeNextMemberNo(allPeople, "thalaikattu", toFamily) };
  await placeInTable(person, toFamily, move.toNo);
  moveLog.push(move);
}

// Cancel (x): every move of this session, newest first, so each one finds the numbers exactly as it left them. Returns the error, or null.
async function undoTableMoves() {
  try {
    while (moveLog.length) {
      const m = moveLog.at(-1), person = allPeople.find((p) => p.id === m.id);
      if (person) await placeInTable(person, m.fromFamily, m.fromNo);
      moveLog.pop();
    }
    return null;
  } catch (error) {
    resetMoveLog();   // half undone: what is in the database now is the truth, a second try from this log would be a guess
    await loadMembers();
    return error;
  }
}

const moveErrorText = (error) => (/people_family_no_unique/.test(error.message || "")
  ? "Somebody else changed these tables at the same moment, so nothing was moved. The page is up to date now: try again."
  : "Could not move: " + (error.message || "no connection") + " The page is up to date now: check where the member is.");

// The member has just moved: bring their new row into view and blink it once (the same blink as the T1, T2 jump buttons).
async function showMovedRow(id) {
  const tr = document.querySelector(`#members-body tr[data-person="${CSS.escape(id)}"]`);
  if (!tr) return;   // a column filter hides them in their new table
  const headerBottom = $("members-thead-wrap").getBoundingClientRect().bottom;   // the sticky header covers the top of the page
  const room = window.innerHeight - headerBottom;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: tr.getBoundingClientRect().top + window.scrollY - headerBottom - room / 2 + tr.offsetHeight / 2, behavior: reduce ? "auto" : "smooth" });
  await whenScrollStops();
  tr.classList.remove("table-blink");
  void tr.offsetWidth;
  tr.classList.add("table-blink");
  setTimeout(() => tr.classList.remove("table-blink"), 1100);
}

async function onTableSelect(select) {
  const person = allPeople.find((p) => p.id === select.closest("tr")?.dataset.person);
  const toFamily = Number(select.value);
  if (!person || toFamily === person.family_group) return;
  if (movingTable || document.body.classList.contains("master-locked")) { select.value = String(person.family_group); return; }
  movingTable = true;
  document.querySelectorAll("#members-body .t-select").forEach((el) => { el.disabled = true; });
  setStatus(`Moving to T${toFamily}…`, false);
  try {
    await moveToTable(person, toFamily);
    await requestRenderRows();   // the member's new row; any cell mid-edit is saved first (members.js)
    setStatus(`Moved to T${toFamily}: S.No. ${person.member_no}.`, false);
  } catch (error) {
    await loadMembers();
    setStatus(moveErrorText(error), true);   // after the reload, which clears the status line
    return;
  } finally {
    movingTable = false;   // before the scroll: the show is only for the eyes, the next pick must not wait for it
  }
  await showMovedRow(person.id);
}

function attachTableMove() {
  $("members-body").addEventListener("change", (e) => {
    if (e.target.classList.contains("t-select")) onTableSelect(e.target);
  });
}
