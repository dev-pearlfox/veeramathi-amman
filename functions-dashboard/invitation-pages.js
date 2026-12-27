// The invitation booklet: builds every page as HTML from the loaded data (data.js) and the fixed wording
// (invitation-text.js), and lays the pages out on sheets the way the print shop's PDF did. invitation.js shows the result
// (preview) and prints it; invitation.css styles it. Sizes are in INCHES because the booklet is a physical print:
// a page is 9 x 12 in, two pages side by side make one 18 x 12 in sheet.
//
// Page order (the same as the printed booklet): 1 cover, 2 invitation letter, 3 donors + appeal, then the long lists
// (head-tax payers, donors) flowing over as many pages as they need, then one page (or more) per fund collection that has donations, the gift-in-kind page, the expense list, and
// last the income/expense summary. Because the sheets are folded, the page count is rounded up to a multiple of 4
// with blank pages after the lists, and the sheets pair pages like the PDF: 12|1, 2|11, 10|3, 4|9, 8|5, 6|7.
//
// Row heights here must match the --rh each table gets (invitation.css), otherwise the page flow would count wrong.

const INV = {
  bodyH: 9.8,      // usable height inside a page's frame (the body is 9.91in tall, a little spare is kept)
  titleH: 0.62,    // a table's title box
  headH: 0.44,     // a table's heading row (two lines)
  totalH: 0.3,     // a total row
  gap: 0.2,        // space between two tables on one page
  tableGap: 0.16,  // the blank line between two family tables inside one list (invTable: the inv-gap row)
  rowBorder: 0.011,// a row's 1px border
  minRows: 3,      // a table is not started on a page that has room for fewer rows than this
  donorRowH: 0.18, // a donor / fund row. At 0.20 the 2026 data (132 donors) needed 4 donor pages and so 3 blank pages to fill the folded sheets; at 0.18 they fit the designer's 3 (45 rows a page) and the booklet is 12 pages
  closingH: 2.35,  // page 11's closing note (5 lines of 16pt at 1.9 line height, 0.24in margin above): reserved under the last expense row
  handsMinH: 1.1,  // and the least room for the two folded-hands pictures under it (they are drawn as tall as the gap allows, up to 1.5in)
  pageW: 9, pageH: 12,
};

const invYearText = (f) => `${f.year}-ம் ஆண்டு`;
// The designer's proof writes the festival three ways: "தை திருவிழா" (expenses, gifts), "திருவிழா" (the head-tax and donor titles) and
// "தைத்திருவிழா" (page 12 sub-heading). The database name is "தை திருவிழா"; these derive the other two from it.
const invFestivalShort = (f) => escapeHtml(f.name).replace(/^தை\s+/, "");
const invFestivalJoined = (f) => escapeHtml(f.name).replace(/^தை\s+/, "தைத்");
// Pages 3, 11 and 12 print an amount as "₹ 1,03,200" (rupee sign, no dot, then a small gap; the owner dropped the dot the proof had and asked for the gap). The member lists on pages 4 to 9 stay plain.
const invRupee = (n) => money(n);   // money() (core.js) already writes the sign and the no-break gap; adding them here again printed "₹ ₹ 5,001" (found 27 Dec)
const invAmount = (n) => (Number(n) > 0 ? invRupee(n) : "-");   // an amount cell: "-" when there is nothing, like the printed booklet
const invByAmountDesc = (a, b) => b.amount - a.amount || (a.name || "").localeCompare(b.name || "");
// Donors: the same amount keeps the receipt order, as in the 2026 final proof (numeric, so 99 comes before 100).
const invByAmountThenReceipt = (a, b) => b.amount - a.amount || String(a.receipt).localeCompare(String(b.receipt), undefined, { numeric: true });

// The donors in the proof's own order (INV_TEXT.donorOrder: receipt numbers); a donor that is not in the list comes after them, by amount.
function invByProofOrder(order) {
  const at = new Map(order.map((receipt, i) => [String(receipt), i]));
  return (a, b) => (at.get(String(a.receipt)) ?? Infinity) - (at.get(String(b.receipt)) ?? Infinity) || invByAmountThenReceipt(a, b);   // Infinity - Infinity is NaN, so "both unlisted" falls through to the amount order
}

// ---------- the data, as table rows ----------

// Returns { rows, gaps }: the rows [S.No., receipt, name, amount] and the set of row indexes where a NEW family table starts
// (not the first). The S.No. counts from 1 again in each table, like the printed booklet; a table's gap is drawn above its first row.
function invPayerRows(f) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const sorted = ledgerEntries
    .filter((e) => e.function_id === f.id && e.santha_checked && !e.absent && byId.has(e.person_id))   // an absent person (Ab. box, Accounts page) never prints, even if a tick got in
    .map((e) => ({ p: byId.get(e.person_id), receipt: e.receipt_no || "", amount: Number(e.santha) || Number(f.santha_amount) || 0 }))
    .sort((a, b) => compareMembers(a.p, b.p));
  const gaps = new Set();
  let n = 0;
  const rows = sorted.map((r, i) => {
    if (i > 0 && r.p.family_group !== sorted[i - 1].p.family_group) { gaps.add(i); n = 0; }
    return [++n, escapeHtml(r.receipt), invNameCell(r.p), money(r.amount)];
  });
  return { rows, gaps };
}

// A leading "திரு." / "திருமதி." is printed in the normal weight; only the initial and the name are bold (invitation.css .inv-ttl). Takes text that is already escaped.
const invTitled = (html) => html.replace(/^(திருமதி\.|திரு\.)/, '<span class="inv-ttl">$1</span>');
const invNameCell = (p) => `${invTitled(escapeHtml(p.name || p.name_en || ""))}${p.place ? ` <small>${escapeHtml(p.place)}</small>` : ""}`;

// Nothing paid (amount 0: a line started and never filled, owner request 27 Dec) is never printed: no row, no number, nothing in the total.
function invIncomeRows(f, kind, order = invByAmountDesc) {
  return incomeEntries
    .filter((r) => r.function_id === f.id && r.kind === kind)
    .map((r) => ({ name: r.name || r.name_en || "", receipt: r.receipt_no || "", amount: Number(r.amount) || 0 }))
    .filter((r) => r.amount > 0)
    .sort(order);
}

function invDonorRows(f) {
  const order = INV_TEXT.donorOrder[f.year];
  return invIncomeRows(f, "donation", order ? invByProofOrder(order) : invByAmountThenReceipt).map((r, i) => [i + 1, escapeHtml(r.receipt), invTitled(escapeHtml(r.name)), money(r.amount)]);
}

function invExpenseRows(f) {
  return expenseEntries
    .filter((r) => r.function_id === f.id)
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    .map((r) => [escapeHtml(r.name), Number(r.amount) || 0])   // the amount stays a number: the sum below adds it up
    .filter(([, amount]) => amount > 0);   // an item of 0 is not printed (owner request 27 Dec; a new function starts with all its items at 0)
}

// ---------- flowing a long list over pages ----------
// `sections` are tables { title, head, cols, cls, rh, rows, total } (see the builders below). Returns
// [{ frags: [{ sec, start, end, last }], used }]: which rows of which table go on which page, and how much of the
// page that fills. A table continues on the next page with its title and heading repeated, like the printed booklet.

// How many rows the family table that starts at row `from` has (its rows up to the next gap).
function invGroupLen(sec, from) {
  let end = from + 1;
  while (end < sec.rows.length && !sec.gaps?.has(end)) end++;
  return end - from;
}

// A list with sec.pageRows: exactly that many rows on each page (the first on the page the previous list ended on), no height check.
function invFlowFixed(sec, pages) {
  const page = () => pages[pages.length - 1];
  let i = 0;
  for (let k = 0; i < sec.rows.length; k++) {
    if (k > 0) pages.push({ frags: [], used: 0 });
    const end = Math.min(sec.rows.length, i + (sec.pageRows[k] ?? sec.rows.length));
    page().frags.push({ sec, start: i, end, last: end >= sec.rows.length });
    i = end;
  }
}

// How much a forced page's rows must grow or shrink (a factor on the list's row height) so the page's tables fill the page body exactly.
// Bounded: a nearly empty page does not get huge rows.
function invFitRows(page) {
  const forced = page.frags.filter((f) => f.sec.pageRows);
  if (!forced.length) return;
  let fixed = 0, rows = 0;
  page.frags.forEach((f, n) => {
    const gaps = [...(f.sec.gaps ?? [])].filter((g) => g > f.start && g < f.end).length;
    fixed += (n ? INV.gap : 0) + INV.titleH + (f.sec.head ? INV.headH : 0) + gaps * INV.tableGap + (f.last && f.sec.total ? INV.totalH : 0);
    rows += (f.end - f.start) * f.sec.rh;   // a row's CSS height already includes its border (collapsed borders)
  });
  const scale = Math.min(1.4, Math.max(0.5, (INV.bodyH - fixed) / rows));
  forced.forEach((f) => (f.scale = scale));
}

function invFlow(sections) {
  const pages = [{ frags: [], used: 0 }];
  const page = () => pages[pages.length - 1];
  sections.filter((s) => s.rows.length).forEach((sec) => {
    if (sec.pageRows) return invFlowFixed(sec, pages);
    const rowH = sec.rh + INV.rowBorder;
    const headH = INV.titleH + (sec.head ? INV.headH : 0);
    let i = 0;
    while (i < sec.rows.length) {
      const gap = page().frags.length ? INV.gap : 0;
      if (page().used + gap + headH + INV.minRows * rowH > INV.bodyH && page().used > 0) pages.push({ frags: [], used: 0 });
      page().used += (page().frags.length ? INV.gap : 0) + headH;
      const start = i;
      while (i < sec.rows.length) {
        const reserve = i + 1 === sec.rows.length ? (sec.total ? INV.totalH : 0) + (sec.after ?? 0) : 0;   // the last row must leave room for the total, and for what follows the table (sec.after)
        const gapH = i > start && sec.gaps?.has(i) ? INV.tableGap : 0;   // the blank line above a new family table (never at the top of a page)
        if (i > start && page().used + gapH + rowH + reserve > INV.bodyH) break;
        if (i > start && gapH && Math.floor((INV.bodyH - page().used - gapH) / rowH) < Math.min(INV.minRows, invGroupLen(sec, i))) break;   // a family table whose first rows would sit alone at the foot of the page starts on the next page, whole
        page().used += gapH + rowH;
        i++;
      }
      const last = i >= sec.rows.length;
      if (last && sec.total) page().used += INV.totalH;
      page().frags.push({ sec, start, end: i, last });
      if (!last) pages.push({ frags: [], used: 0 });
    }
  });
  pages.forEach(invFitRows);
  return pages.filter((p) => p.frags.length);
}

// ---------- HTML pieces ----------

const invCorners = (set) => (set === "top" ? ["tl", "tr"] : ["tl", "tr", "bl", "br"]).map((c) => `<img class="inv-corner inv-corner-${c}" src="invitation/corner.png" alt="" />`).join("");

// The gold ornaments in the middle of the top and bottom edges: only the rich festive WhatsApp PDF shows them (invitation-festive.css);
// everywhere else they are display:none. Two scroll wings (the right one mirrored) and a centre piece; the bottom one leaves room for the page number.
const invMiddle = () => ["top", "bottom"].map((edge) => `<div class="inv-mid inv-mid-${edge}" aria-hidden="true"><img class="inv-mid-wing inv-mid-left" src="invitation/gold-wing.svg" alt="" /><img class="inv-mid-center" src="invitation/gold-center.svg" alt="" /><img class="inv-mid-wing" src="invitation/gold-wing.svg" alt="" /></div>`).join("");

// One page: the frame, an optional ornate corner set (ornate: true = four corners, "top" = the top two), the content, and the page number (the cover has none).
function invPage(no, inner, { ornate = false, credit = "", padding = false } = {}) {
  return `<section class="inv-page" data-page="${no}"${padding ? ' data-padding="1"' : ""} contenteditable="false" spellcheck="false">
    <div class="inv-frame${ornate ? " inv-ornate" : ""}${ornate === true ? " inv-ornate-all" : ""}">${ornate ? invCorners(ornate) : ""}${invMiddle()}<div class="inv-body">${inner}</div>${no > 1 ? `<span class="inv-badge" contenteditable="false">${no}</span>` : ""}</div>${credit ? `<p class="inv-credit">${credit}<img class="inv-credit-mark" src="invitation/pearlfox-logo.png" alt="PearlFox"></p>` : ""}
  </section>`;
}

const invTitle = (text, wrapClass = "") => `<div class="inv-title-wrap ${wrapClass}"><h2 class="inv-title">${text}</h2></div>`;

function invTable(sec, from, to, withTotal, scale = 1) {
  const cols = `<colgroup>${sec.cols.map((w) => `<col style="width:${w}in">`).join("")}</colgroup>`;
  const head = sec.head ? `<thead><tr>${sec.head.map((h) => `<th>${h}</th>`).join("")}</tr></thead>` : "";
  const row = (cells) => `<tr>${cells.map((c, i) => `<td class="${sec.cls[i]}">${c}</td>`).join("")}</tr>`;
  // A blank line (inv-gap, borderless at the sides so the tables look separate) above the first row of each new family table,
  // except at the top of a page (from).
  const gap = `<tr class="inv-gap"><td colspan="${sec.cols.length}"></td></tr>`;
  const body = sec.rows.slice(from, to).map((r, i) => (sec.gaps?.has(from + i) && i > 0 ? gap : "") + row(r)).join("");
  const total = withTotal && sec.total ? `<tr class="inv-total"><td colspan="${sec.cols.length - 1}">${sec.total.label}</td><td class="amt">${sec.total.amount}</td></tr>` : "";
  return `<table class="inv-t${sec.head ? " inv-tight" : ""}${sec.tableClass ? ` ${sec.tableClass}` : ""}" style="--rh:${+(sec.rh * scale).toFixed(4)}in;--fs:${+(sec.fs * Math.min(1.2, Math.max(1, scale))).toFixed(2)}pt">${cols}${head}<tbody>${body}${total}</tbody></table>`;
}

const invBlock = (frag) => `<div class="inv-blk">${invTitle(frag.sec.title)}${invTable(frag.sec, frag.start, frag.end, frag.last, frag.scale)}</div>`;

// ---------- the tables of the lists ----------

// Columns of a numbered list (number, receipt, name, amount) in a 7.3in wide table. The number, receipt and amount columns are
// only as wide as their header words; the amount column grows only if the total ("1,74,455") needs more, and the name
// column gets all the rest.
function invListCols(total) {
  const amt = Math.max(0.68, +(0.07 * money(total).length + 0.05).toFixed(2));   // 0.68 in at least: the whole word தொகை fits its header
  return [0.46, 0.57, +(7.3 - 0.46 - 0.57 - amt).toFixed(2), amt];   // 0.46 in for வ. எண்: the whole header fits
}

function invPayerSection(f) {
  const { rows, gaps } = invPayerRows(f);
  const sum = rows.reduce((t, r) => t + parseMoney(r[3]), 0);
  return { title: `${invYearText(f)} ${invFestivalShort(f)} தலைக்கட்டு வரி செலுத்தியவர்கள்`, head: ["வ.<br>எண்", "இரசீது<br>எண்", "பெயர்", "தொகை"],
    cols: invListCols(sum), cls: ["n", "r", "name", "amt"], rh: 0.24, fs: 10.5, rows, gaps, pageRows: INV_TEXT.pageRows[f.year]?.payers, total: { label: "மொத்தம்", amount: money(sum) } };
}

function invDonorSection(f) {
  const rows = invDonorRows(f);
  const sum = rows.reduce((t, r) => t + parseMoney(r[3]), 0);
  return { title: `${invYearText(f)} ${invFestivalShort(f)} நன்கொடை வழங்கியவர்கள்`, head: ["வ.<br>எண்", "இரசீது<br>எண்", "பெயர்", "தொகை"],
    cols: invListCols(sum), cls: ["n", "r", "name", "amt"], rh: INV.donorRowH, fs: 9, rows, pageRows: INV_TEXT.pageRows[f.year]?.donors, total: { label: "மொத்தம்", amount: money(sum) } };
}

// One fund collection of the function (funds.js): its donors, in a table with the fund's own title. buildInvitation flows each fund on
// its own, so every fund starts on a fresh page. Money in a fund is not in the function's வரவு, but it is printed here.
function invFundSection(f, fund) {
  const rows = invIncomeRows(f, fundKindKey(fund.id)).map((r, i) => [i + 1, escapeHtml(r.receipt), invTitled(escapeHtml(r.name)), money(r.amount)]);
  const sum = rows.reduce((t, r) => t + parseMoney(r[3]), 0);
  return { title: `${invYearText(f)} ${escapeHtml(f.name)} - ${escapeHtml(fund.title)} நன்கொடை வழங்கியவர்கள்`, head: ["வ.<br>எண்", "இரசீது<br>எண்", "பெயர்", "தொகை"],
    cols: invListCols(sum), cls: ["n", "r", "name", "amt"], rh: INV.donorRowH, fs: 9, rows, total: { label: "மொத்தம்", amount: money(sum) } };
}

function invExpenseSection(f) {
  const expenses = invExpenseRows(f);
  const sum = expenses.reduce((t, r) => t + r[1], 0);
  const rows = expenses.map(([name, amount]) => [name, invRupee(amount)]);
  return { title: `${invYearText(f)} ${escapeHtml(f.name)} செலவினங்கள்`, head: null, tableClass: "inv-expenses", cols: [6.3, 1.0], cls: ["name", "amt"], rh: 0.2, fs: 9.5, rows,   // the amount column fits "₹ 2,00,260" in the total row
    total: { label: "மொத்த செலவுகள்", amount: invRupee(sum) }, after: INV.closingH + INV.handsMinH };
}

// Page 11, under the expenses table: the closing note, and below it the two folded hands in the gap down to the page's end. The gap is whatever the table leaves
// (the flow reserves INV.handsMinH at least), so the pictures never touch the text; they are as tall as the gap allows (invitation.css .inv-hands).
// The booklet shows the proof's line drawing; the two colour prints swap it for a colour woman (data-photo, invitation.js; the left one is the mirrored copy so that both look into the page).
const invClosing = (f) => `<div class="inv-closing"><div class="inv-note"><p>${INV_TEXT.annadhanamCall(f.year)}</p></div>
  <div class="inv-hands"><img class="inv-namaste" src="invitation/namaste.png" data-photo="invitation/namaste-woman-left.png?v=3" alt=""><img class="inv-namaste inv-namaste-r" src="invitation/namaste.png" data-photo="invitation/namaste-woman-right.png?v=3" alt=""></div></div>`;

// ---------- the fixed-layout pages (the cover and the letter are in invitation-cover.js) ----------

function invDonorsPage(no, f) {   // page 3
  const rows = invIncomeRows(f, "thirupani");
  const total = rows.reduce((t, r) => t + r.amount, 0);
  const rh = Math.max(0.17, Math.min(0.27, 4.2 / Math.max(rows.length, 1)));   // 4.2in for the rows (3.5 while the contacts table was on this page)
  const amountText = (n) => `${invRupee(n)}/-`;
  // The amount column is as wide as its longest text (the total, usually), never narrower than 0.95in: a 7-digit amount used to be cut short with "...".
  // 0.075in a character is a little more than the widest digit of this bold 10pt font; 0.2in is the cell's two paddings. The total line below gets the same width.
  const amtCol = Math.max(0.95, +(0.075 * Math.max(...rows.map((r) => amountText(r.amount).length), amountText(total).length) + 0.2).toFixed(2));
  const list = rows.map((r) => `<tr><td class="name">${escapeHtml(r.name)}</td><td class="amt">${amountText(r.amount)}</td></tr>`).join("");
  return invPage(no, `
    ${invTitle(INV_TEXT.annadhanamTitle)}
    <div class="inv-center">${INV_TEXT.annadhanamLines.map((l) => `<p>${l}</p>`).join("")}</div>
    <hr class="inv-rule" />
    ${invTitle(INV_TEXT.thirupaniTitle)}
    <table class="inv-t inv-plain" style="--rh:${rh}in;--fs:10pt"><colgroup><col><col style="width:${amtCol}in"></colgroup><tbody>${list}</tbody></table>
    <p class="inv-total-line"><span>மொத்தம்</span><b style="width:${(amtCol - 0.2).toFixed(2)}in">${amountText(total)}</b></p>
    <div class="inv-appeal">${INV_TEXT.appeal.map((l) => `<p>${l}</p>`).join("")}</div>
    <p class="inv-signoff">${INV_TEXT.signoff}</p>`, { ornate: true });
}

// Page 10: gifts in kind. Nothing in the database for it: the rows come from INV_TEXT.gifts for the year (typed in from the
// printed booklet), and a year with none prints a blank table to type into (the pages can be edited in the preview).
function invGiftsPage(no, f) {
  const title = `${invYearText(f)} ${escapeHtml(f.name)}விற்கு<br>அன்பளிப்பு வழங்கியவர்கள்`;   // two lines: a compact box
  const cell = (text) => escapeHtml(text)
    .replace(/\*([^*]+)\*/g, "<b>$1</b>")   // *name* = bold
    .replace(/\{([^}]*)\}/g, '<span class="loc">$1</span>')   // {place}: the Rich Festive print hides it (invitation-gifts.css)
    .replace(/(^|\s)(திருமதி|திரு)\.[ \t]*/g, '$1<span class="hon">$2. </span>')   // Thiru. / Thirumathi.: hidden the same way
    .replace(/\n/g, "<br>") || "&nbsp;";
  const itemCell = (text) => cell(text).replace(/<br>/g, " <br>");   // (a space before each break: the Rich Festive cards hide the breaks and run the item name on)
  const gifts = INV_TEXT.gifts[f.year] ?? Array(22).fill(["", ""]);
  // --pic: the item's picture, used ONLY by the Rich Festive print (invitation-gifts.css); a blank row of a year still to be typed gets none
  const pic = (item) => (item ? `url(invitation/gifts/${(INV_TEXT.giftPictures.find(([words]) => new RegExp(words).test(item)) ?? [0, "gift"])[1]}.jpg)` : "none");
  const rows = gifts.map(([item, who]) => `<tr style="--pic:${pic(item)}"><td class="item">${itemCell(item)}</td><td class="who">${cell(who)}</td></tr>`).join("");
  return invPage(no, `${invTitle(title, "inv-title-compact")}<div class="inv-gifts-box"><table class="inv-gifts"><colgroup><col style="width:2.3in"><col></colgroup><tbody>${rows}</tbody></table></div>`, { ornate: true });   // compact title: it must stay clear of the four corner flowers
}

function invSummaryPage(no, f) {   // page 12
  const s = summarize(new Set([f.id]));
  const x = s.income.extra;
  const y = invYearText(f);
  const incomeRows = [
    [`${y} திருவிழா கையிருப்பு`, x["carry-forward"]],
    ["உண்டியல் வரவு", x.hundi],
    ["கோயில்திருப்பணி பெயிண்டிங் நன்கொடை வரவு", x.thirupani],
    [`${y} பௌர்ணமி பூஜை, கோவில் பராமரிப்பு மற்றும் முடி காணிக்கை வரவுகள்`, x.pournami],
    [`${y} தலைக்கட்டு வரி ரசீது படி வரவு`, s.income.santha],
    [`${y} திருவிழாவிற்கு நன்கொடை ரசீது படி வரவு`, x.donation],
  ];
  const totalIncome = incomeRows.reduce((t, r) => t + (Number(r[1]) || 0), 0);
  const { iyer = 0, cleaners = 0, abhishekam = 0 } = INV_TEXT.templeCosts[f.year] ?? {};
  // The three temple costs are expense lines in the database already (found in the 23 Dec 2026 audit: the lines are inside `s.expense`), so they
  // are shown on their own rows and taken OUT of the festival row; the total is the expense list as it is. Adding them again counted them twice.
  const templeCosts = iyer + cleaners + abhishekam;
  const totalExpense = s.expense;
  const tr = (label, amount, cls = "") => `<tr class="${cls}"><td class="name">${label}</td><td class="amt">${invAmount(amount)}</td></tr>`;
  const item = (label, amount) => (Number(amount) > 0 ? tr(label, amount) : "");   // an item row of 0 is left out (owner request 27 Dec); the total rows always stay
  const table = (rows, cls = "") => `<table class="inv-sum ${cls}"><colgroup><col><col style="width:1.45in"></colgroup><tbody>${rows}</tbody></table>`;
  const requests = INV_TEXT.requests.map(([n, text]) => `<p><span>${n}</span>${text}</p>`).join("");
  const contacts = INV_TEXT.contacts.map((c) => `<tr><td>${c[0]}</td><td>${c[1]}</td><td>${c[2]}</td><td>${c[3]}</td></tr>`).join("");
  return invPage(no, `
    ${invTitle(`${y} மொத்த வரவுகள் விபரம்`, "inv-title-low")}
    ${table(incomeRows.map(([l, a]) => item(l, a)).join("") + tr("மொத்த வரவுகள்", totalIncome, "ctr"))}
    <h3 class="inv-title inv-sub">${y} மொத்த செலவுகள் விபரம்</h3>
    ${table(item(`${y} ${escapeHtml(f.name)} செலவினங்கள்`, s.expense - templeCosts) + item("ஐயர் சம்பளம் + போனஸ் உட்பட", iyer) + item("தூய்மை பணியாளர் சம்பளம் + போனஸ் உட்பட", cleaners) +
      item("அபிஷேக பொருட்கள் + பராமரிப்பு செலவுகள் மாலைகள் மற்றும் பூக்கள் + அன்னதானம்", abhishekam) + tr("மொத்த செலவுகள்", totalExpense, "ctr"))}
    <h3 class="inv-title inv-sub">${y} டிசம்பர் மாத மொத்த கையிருப்பு</h3>
    ${table(tr(`${y} ${escapeHtml(f.name)} தலைக்கட்டு வரி, நன்கொடை மற்றும் முடி காணிக்கை, பௌர்ணமி பூஜை, கோவில் பராமரிப்பு மொத்த வரவுகள்`, totalIncome) +
      tr(`${f.year}-ம் ஆண்டின் ${invFestivalJoined(f)}, பௌர்ணமி பூஜை கோயில் பராமரிப்பு மொத்த செலவினங்கள்`, totalExpense) +
      tr("மொத்த கையிருப்பு", totalIncome - totalExpense, "ctr"), "inv-sum-closing")}
    <hr class="inv-rule" />
    <h3 class="inv-request-title">${INV_TEXT.requestsTitle}</h3>
    <div class="inv-requests">${requests}</div>
    <div class="inv-contacts-block">
      <h3 class="inv-contacts-title">${INV_TEXT.contactsTitle}</h3>
      <table class="inv-contacts"><tbody>${contacts}</tbody></table>
    </div>`, { ornate: true, credit: INV_TEXT.creditLabel });
}

// ---------- the whole booklet ----------

// A padding page is one of the blank pages added so the folded sheets work out. The printer's booklet needs it; a PDF read page by page
// (WhatsApp, festive) does not. Typed into in the preview, it is no longer blank and so is kept.
const invIsPaddingPage = (page) => page.dataset.padding === "1" && !page.querySelector(".inv-body").textContent.trim();

// The booklet's pages as copies, in page order (the sheets are in printing order), without the padding pages and with the
// page numbers counted again. Used by the WhatsApp PDFs and the Word download.
function invPagesInOrder() {
  const pages = [...$("inv-sheets").querySelectorAll(".inv-page")].sort((a, b) => Number(a.dataset.page) - Number(b.dataset.page)).filter((p) => !invIsPaddingPage(p));
  return pages.map((p, i) => {
    const copy = p.cloneNode(true);
    copy.contentEditable = "false";
    const badge = copy.querySelector(".inv-badge");   // the cover has none
    if (badge) badge.textContent = i + 1;
    return copy;
  });
}

// Page numbers on a sheet. n pages (a multiple of 4): sheet k front = [n-2k, 1+2k], back = [2+2k, n-1-2k].
function invImpose(n) {
  const sheets = [];
  for (let k = 0; k < n / 4; k++) {
    sheets.push({ label: `Sheet ${k + 1}, front`, pages: [n - 2 * k, 1 + 2 * k] });
    sheets.push({ label: `Sheet ${k + 1}, back`, pages: [2 + 2 * k, n - 1 - 2 * k] });
  }
  return sheets;
}

// Returns { sheets: html, pageCount }. `f` is the function (accounts year) the booklet is about.
function buildInvitation(f) {
  const blocks = [];   // page builders (no) => html, in booklet order
  blocks.push((no) => invCoverPage(no, f));
  blocks.push((no) => invLetterPage(no, f));
  blocks.push((no) => invDonorsPage(no, f));
  const fundPages = fundCollections.filter((x) => x.function_id === f.id).flatMap((fund) => invFlow([invFundSection(f, fund)]));   // a fund with no donations has no page
  [...invFlow([invPayerSection(f), invDonorSection(f)]), ...fundPages].forEach((p) =>
    blocks.push((no) => invPage(no, p.frags.map((frag) => invBlock(frag)).join(""))));
  const listEnd = blocks.length;
  blocks.push((no) => invGiftsPage(no, f));
  const expenseSec = invExpenseSection(f);
  let expensePages = invFlow([expenseSec]);
  if (!expensePages.length) expensePages = [{ frags: [{ sec: expenseSec, start: 0, end: 0, last: true }], used: INV.titleH + INV.totalH }];   // no lines yet: still an (empty) page
  expensePages.forEach((p, i, all) => {
    blocks.push((no) => {
      // The table stops at its total row; the closing note follows right under it on the last expense page, then the folded hands in the gap that is left.
      return invPage(no, `${invBlock(p.frags[0])}${i === all.length - 1 ? invClosing(f) : ""}`);
    });
  });
  blocks.push((no) => invSummaryPage(no, f));

  const pad = (4 - (blocks.length % 4)) % 4;   // blank pages so the folded sheets work out
  blocks.splice(listEnd, 0, ...Array.from({ length: pad }, () => (no) => invPage(no, "", { padding: true })));

  const pages = blocks.map((make, i) => make(i + 1));
  const sheets = invImpose(pages.length).map((s) =>
    `<div class="inv-sheet-wrap"><div class="inv-sheet">${s.pages.map((n) => pages[n - 1]).join("")}</div></div>`);
  return { sheets: sheets.join(""), pageCount: pages.length };
}
