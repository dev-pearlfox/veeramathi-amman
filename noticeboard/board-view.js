// Draws the noticeboard: the function chips, the visitor's own card(s) in big letters, then the search box and the table.
// board-login.js owns the sign-in and calls showBoard(); nothing here writes anywhere (the page can only read).

let boardData = null, shownFunctionId = null, searchText = "";
let showRoll = false;   // the Roll No. column / pill (and the pill on the visitor's own card, owner 8 Jan) is hidden when the page opens (owner, 27 Dec); the button at the top shows it. Not remembered: every visit starts hidden.
const $ = (id) => document.getElementById(id);

const money = (n) => `<span class="nb-amt">${formatRupees(n)}</span>`;
const dash = '<span class="nb-none">–</span>';

// One head-tax cell. `big` is the visitor's own card (words), else the table (the amount, or a dash).
function headTaxHtml(h, big) {
  if (h.state === "paid") return big ? `<span class="nb-ok">${t("paid")}</span> ${money(h.amount)}` : money(h.amount);
  if (h.state === "absent") return `<span class="nb-away">${t("absent")}</span>`;
  if (h.state === "unpaid") return big ? `<span class="nb-no">${t("notPaid")}</span>` : dash;
  return big ? `<span class="nb-none">${t("noTax")}</span>` : dash;
}
const payHtml = (amount, big) => (amount > 0 ? (big ? `<span class="nb-ok">${t("paid")}</span> ${money(amount)}` : money(amount)) : big ? `<span class="nb-no">${t("notPaid")}</span>` : dash);

// The money cells of one row as [label, html] pairs, in column order (shared by the table row and the big card, so they cannot disagree).
function cellsOf(row, cols, big) {
  const showHeadTax = cols.headTax && !(big && row.headTax.state === "none");   // a donor's big card has no head-tax box at all
  const cells = showHeadTax ? [[t("headTax"), headTaxHtml(row.headTax, big)]] : [];
  cols.kinds.forEach((k, i) => cells.push([kindLabel(k), payHtml(row.pays[i], big)]));
  return cells;
}

const matchesSearch = (row) => {
  const q = searchText.trim().toLowerCase();
  return !q || [row.roll, row.person.name, row.person.name_en].some((v) => String(v ?? "").toLowerCase().includes(q));
};

function ownCardsHtml(rows, cols) {
  const mine = rows.filter((r) => r.mine);
  if (!mine.length) return "";
  return `<section class="nb-mine" aria-label="${esc(t("mine"))}"><h2>${t("mine")}</h2>${mine.map((r) => `
    <article class="nb-mine-card"><div class="nb-mine-who">${showRoll ? `<span class="nb-mine-roll">${esc(r.roll)}</span>` : ""}<span class="nb-mine-name">${esc(nbName(r.person))}</span></div>
      <dl class="nb-mine-grid">${cellsOf(r, cols, true).map(([label, html]) => `<div><dt>${esc(label)}</dt><dd>${html}</dd></div>`).join("")}</dl></article>`).join("")}</section>`;
}

function rowHtml(r, cols) {
  const noTax = cols.headTax && r.headTax.state === "none";   // a donor who never paid head tax: the table keeps its dash, a phone's card has no such tile (owner, 8 Jan)
  const cells = cellsOf(r, cols, false), tiles = cells.length - (noTax ? 1 : 0);
  const cellHtml = ([label, html], i) => {
    const cls = ["nb-pay", html === dash ? "nb-blank" : "", noTax && i === 0 ? "nb-na" : "", tiles % 2 && i === cells.length - 1 ? "nb-wide" : ""].filter(Boolean).join(" ");   // nb-wide: an odd count leaves the last tile alone on its line, it takes the whole line
    return `<td class="${cls}" data-label="${esc(label)}">${html}</td>`;
  };
  return `<tr class="${r.mine ? "nb-me" : ""}">${showRoll ? `<td class="nb-roll">${esc(r.roll)}</td>` : ""}<td class="nb-name">${esc(nbName(r.person))}</td>${cells.map(cellHtml).join("")}</tr>`;
}
const barHtml = (text, span) => `<tr class="nb-bar"><td colspan="${span}"><span>${esc(text)}</span></td></tr>`;

// (data-label: the column title, which board.css prints inside each tile when a phone draws the rows as cards; nb-blank marks an empty amount (a dash):
// the phone's cards keep those tiles too, with the dash in red (board.css), so every card is the same shape.)
// Rows in Overview order with a bar over each family table and over the donors. A bar whose rows are all filtered out disappears with them.
function tableBodyHtml(rows, cols) {
  const span = (showRoll ? 1 : 0) + 1 + cols.kinds.length + (cols.headTax ? 1 : 0), shown = rows.filter(matchesSearch);
  if (!shown.length) return `<tr><td colspan="${span}" class="nb-empty">${t("noRows")}</td></tr>`;
  let html = "", lastGroup = null;
  shown.forEach((r) => {
    const group = r.isHead ? `f${r.person.family_group ?? 0}` : "donors";
    if (group !== lastGroup) {
      const size = shown.filter((x) => (x.isHead ? `f${x.person.family_group ?? 0}` : "donors") === group).length;
      html += barHtml(r.isHead ? `${t("family")} ${r.person.family_group ?? ""} - ${size} ${t("people")}` : `${t("donors")} - ${size}`, span);
      lastGroup = group;
    }
    html += rowHtml(r, cols);
  });
  return html;
}

function tableHeadHtml(cols) {
  return `<tr>${showRoll ? `<th class="nb-roll">${t("roll")}</th>` : ""}<th class="nb-name">${t("name")}</th>${cols.headTax ? `<th class="nb-pay">${t("headTax")}</th>` : ""}${cols.kinds.map((k) => `<th class="nb-pay">${esc(kindLabel(k))}</th>`).join("")}</tr>`;
}

const functionTitle = (fn) => `${fn.name} ${fn.year}`;
function chipsHtml() {
  return boardData.functions.map((fn) => `<button type="button" class="nb-chip${fn.id === shownFunctionId ? " active" : ""}" data-fn="${fn.id}">${esc(functionTitle(fn))}</button>`).join("");
}

// Redraws what depends on the function, the language or the search text. The search box itself is never redrawn (it would lose the cursor).
function drawBoard() {
  const fn = boardData.functions.find((f) => f.id === shownFunctionId);
  $("nb-chips").innerHTML = chipsHtml();   // the chips (computer) and the dropdown (phone) are the same choice; board.css shows one of them
  $("nb-fn-select").innerHTML = boardData.functions.map((f) => `<option value="${f.id}"${f.id === shownFunctionId ? " selected" : ""}>${esc(functionTitle(f))}</option>`).join("");
  $("nb-gallery").textContent = t("gallery");
  $("nb-roll-label").textContent = t("rollToggle");
  $("nb-roll-toggle").setAttribute("aria-checked", String(showRoll));   // board.css draws the knob from this
  $("nb-table").classList.toggle("nb-no-roll", !showRoll);   // board.css: no pinned Roll No. column, the name is pinned instead; a phone card's name takes the whole line
  $("nb-search").placeholder = t("search");
  $("nb-logout").textContent = t("logout");
  $("nb-title").textContent = t("title");
  $("nb-sub").textContent = t("subtitle");
  document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("active", b.dataset.lang === boardLang));
  if (!fn) { $("nb-mine").innerHTML = ""; $("nb-thead").innerHTML = ""; $("nb-tbody").innerHTML = `<tr><td class="nb-empty">${t("noFunction")}</td></tr>`; return; }
  const { cols, rows } = boardFor(boardData, fn);
  $("nb-mine").innerHTML = ownCardsHtml(rows, cols);
  $("nb-thead").innerHTML = tableHeadHtml(cols);
  $("nb-tbody").innerHTML = tableBodyHtml(rows, cols);
  $("nb-table").style.setProperty("--nb-pay-cols", cols.kinds.length + (cols.headTax ? 1 : 0));
}

function showBoard(data) {
  boardData = data;
  shownFunctionId = data.functions[0]?.id ?? null;   // the newest function first (the database sends them newest year first)
  $("nb-gate").hidden = true;
  $("nb-board").hidden = false;
  drawBoard();
}

$("nb-chips").addEventListener("click", (e) => { const b = e.target.closest("[data-fn]"); if (b) { shownFunctionId = b.dataset.fn; drawBoard(); } });
$("nb-fn-select").addEventListener("change", (e) => { shownFunctionId = e.target.value; drawBoard(); });
$("nb-roll-toggle").addEventListener("click", () => { showRoll = !showRoll; if (boardData) drawBoard(); });
$("nb-search").addEventListener("input", (e) => { searchText = e.target.value; if (boardData) drawBoard(); });
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => { setBoardLang(b.dataset.lang); if (boardData) drawBoard(); applyGateText(); }));
