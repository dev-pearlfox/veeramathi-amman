// The one printing routine shared by the Accounts page (print.js) and the Members page (members-print.js).
// printTable() fills the print-only block (#print-sheet, a direct child of <body>) with a clean table and opens the
// browser's print dialog, where "Save as PDF" is one click; style.css (@media print) hides everything else.
// Rows are read from what is on screen (printRows), so a filter typed into a table also filters the printout.
// Needs escapeHtml from shared.js, so load it after shared.js.

const PRINT_NUMBER = /^-?(₹\s*)?[\d,]+(\.\d+)?$/;   // an amount may carry the rupee sign (money-format.js formatRupees): the column still lines up on the right

// What one cell shows: an input's value, the சந்தா amount only if it is ticked, "Yes" for a ticked Avoid, else the text.
function printCellText(cell) {
  const santha = cell.querySelector(".f-santha-check");
  if (santha) return santha.checked ? cell.querySelector(".santha-amount").textContent.trim() : "-";
  const avoid = cell.querySelector(".avoid-check, .f-absent-check");   // Avoid (Members page) and Ab. (absent.js, Accounts page): a tick prints as "Yes"
  if (avoid) return avoid.checked ? "Yes" : "";
  const input = cell.querySelector("input");
  if (input?.type === "date") return input.value.split("-").reverse().join("-");   // 1980-05-12 prints as 12-05-1980
  const text = (input ? input.value : cell.textContent).trim();
  const code = cell.querySelector(".cc-btn")?.dataset.cc;   // a mobile number from another country prints with its code (India's +91 is left off, as before)
  return code && code !== "+91" && text ? `${code} ${text}` : text;
}

const printRow = (tr) => [...tr.children].filter((c) => !c.classList.contains("ic-del") && !c.classList.contains("print-skip") && !c.hidden).map(printCellText);   // a hidden cell (income.js: a hidden column) has no title, so no column
const printRows = (selector) => [...document.querySelectorAll(selector)].map(printRow);

// `numeric[i]` is true for a column of numbers: its title and every cell (even a "-") are right-aligned together.
function printCells(tag, cells, numeric) {
  return cells.map((c, i) => `<${tag}${numeric[i] ? ' class="num"' : ""}>${escapeHtml(c)}</${tag}>`).join("");
}

// heading: the line under the site name; fileTitle: the default PDF file name; head/body/foot: arrays of rows of text.
function printTable({ heading, fileTitle, head, body, foot = [] }) {
  const numeric = head.map((_, i) => body.some((r) => PRINT_NUMBER.test(r[i])));
  const rows = (list, tag = "td") => list.map((r) => `<tr>${printCells(tag, r, numeric)}</tr>`).join("");
  document.getElementById("print-sheet").innerHTML = `
    <h1>Sri Veeramathi Amman Thunai</h1>
    <h2>${escapeHtml(heading)}</h2>
    <p class="print-meta">printed ${new Date().toLocaleDateString()}</p>
    <table><thead><tr class="print-pf-row"><td colspan="${head.length}">${pearlfoxMarkHtml()}</td></tr>${rows([head], "th")}</thead><tbody>${rows(body) || `<tr><td colspan="${head.length}">Nothing recorded.</td></tr>`}</tbody>
      <tfoot>${rows(foot)}</tfoot></table>`;

  // The browser uses the page title as the default PDF file name, so give it a useful one for the print only.
  const originalTitle = document.title;
  document.title = fileTitle;
  window.addEventListener("afterprint", () => { document.title = originalTitle; }, { once: true });
  window.print();
}
