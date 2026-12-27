// Admin > Log History. Shows what was added, changed or deleted in the last 90 days, on the Members, Accounts and Admin pages.
// The rows are written by the database itself (supabase/migrate-log-history.sql: a trigger on each table fills change_log), so nothing
// here can miss a change or fake one. This file only READS change_log and draws it. Until that SQL is run the card says so.
// Rows are plain: action (added / changed / deleted), table_name, label (who or what), detail (income tab), function_label, who, at,
// changes ({column: [old, new]} for changed, {column: value} for added and deleted).

const LOG_DAYS = 90, LOG_PAGE_SIZE = 100, LOG_STALE_MS = 60000, LOG_MAX_ROWS = 1000;
const LOG_TYPES = [["all", "All"], ["added", "Added"], ["changed", "Changed"], ["deleted", "Deleted"]];
const LOG_PAGES = [["all", "All pages"], ["Members", "Members"], ["Accounts", "Accounts"], ["Admin", "Admin"]];
const LOG_PAGE_OF = { people: "Members", functions: "Admin", fund_collections: "Admin" };   // every other table is the Accounts page
const LOG_WHAT = { people: "Member", ledger_entries: "Member payment", income_entries: "Income line", expense_entries: "Expense line",
  materials: "Material", functions: "Function", fund_collections: "Fund collection", receipt_counter: "Receipt counter" };
const LOG_COLUMNS = {
  name: "Name", name_en: "English name", place: "Place", address: "Home address", postal_address: "Postal address", mobile: "Mobile",
  mobile2: "2nd mobile", dob: "Date of birth", avoid: "Avoid", member_no: "S.No.", roll_number: "Roll No.", donor_no: "Donor no.",
  family_group: "Family table", member_group: "List", person_id: "Member", function_id: "Function", receipt_no: "Receipt no.",
  santha: "Head tax", santha_checked: "Head tax paid", absent: "Absent", donation: "Donation", total: "Total", paid: "Remark", kind: "Tab", received_on: "Date",
  phone: "Phone", amount: "Amount", note: "Note", year: "Year", santha_amount: "Head tax price", mudi_kanikai_amount: "Mudi kanikai price",
  hidden_income_kinds: "Hidden tabs", completed: "Completed", locked: "Locked", title: "Fund name", item_name: "Item", quantity: "Quantity",
  unit: "Unit", cost: "Cost", next_no: "Next receipt no.",
};
const LOG_MONEY_COLUMNS = new Set(["amount", "santha", "donation", "total", "cost", "santha_amount", "mudi_kanikai_amount"]);

let logRows = [], logLoadedAt = 0, logLoading = false, logNeedsSql = false, logShown = LOG_PAGE_SIZE;
const logFilter = { type: "all", page: "all", text: "" };

const logPageOf = (row) => LOG_PAGE_OF[row.table_name] || "Accounts";
const logColumn = (col) => LOG_COLUMNS[col] || col;
const logWho = (email) => (email === ACCOUNTS_EMAIL ? "Accounts login" : email === DASHBOARD_EMAIL ? "Dashboard login" : email || "");

// An income tab key (hundi, carry-forward ...) shows as its tab name; a fund name stays as it is.
function logTabName(key) {
  const kind = typeof INCOME_KINDS !== "undefined" ? INCOME_KINDS.find((k) => k.key === key) : null;
  return kind ? kind.label : key;
}

function logValue(col, value) {
  if (value === null || value === undefined || value === "") return "empty";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return value.map((v) => logValue(col, v)).join(", ") || "empty";
  if (typeof value === "object") return Object.values(value).filter(Boolean).join(", ") || "empty";
  if (col === "kind") return logTabName(String(value));
  if (LOG_MONEY_COLUMNS.has(col) && !Number.isNaN(Number(value))) return formatRupees(Number(value));
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));   // dates are shown dd-mm-yyyy, like the pages
  return date ? `${date[3]}-${date[2]}-${date[1]}` : String(value);
}

// The words a row can be found by (search box): the name, the function, the tab, the column names and the values.
const logSearchText = (row) => [row.label, row.function_label, row.detail, LOG_WHAT[row.table_name], logPageOf(row), logWho(row.who),
  ...Object.entries(row.changes || {}).flatMap(([col, v]) => [logColumn(col), logValue(col, Array.isArray(v) && row.action === "changed" ? v[1] : v),
    ...(row.action === "changed" && Array.isArray(v) ? [logValue(col, v[0])] : [])])].join(" ").toLowerCase();

function logChangesHtml(row) {
  const entries = Object.entries(row.changes || {});
  if (!entries.length) return "";
  if (row.action === "changed") {
    return `<ul class="log-diff">${entries.map(([col, pair]) => `<li><span class="log-col">${escapeHtml(logColumn(col))}</span>
      <del>${escapeHtml(logValue(col, pair[0]))}</del> <span aria-label="changed to">&rarr;</span> <ins>${escapeHtml(logValue(col, pair[1]))}</ins></li>`).join("")}</ul>`;
  }
  return `<p class="log-values">${entries.map(([col, v]) => `<span class="log-chip"><b>${escapeHtml(logColumn(col))}</b> ${escapeHtml(logValue(col, v))}</span>`).join(" ")}</p>`;
}

const logDayKey = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
function logDayTitle(iso) {
  const key = logDayKey(iso);
  if (key === logDayKey(new Date().toISOString())) return "Today";
  if (key === logDayKey(new Date(Date.now() - 864e5).toISOString())) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
const logTime = (iso) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });

function logItemHtml(row) {
  const what = LOG_WHAT[row.table_name] || row.table_name;
  const where = [logPageOf(row) + " page", what, row.detail ? logTabName(row.detail) : "", row.table_name === "functions" ? "" : row.function_label].filter(Boolean);
  return `<li class="log-item log-${row.action}">
    <span class="log-badge">${row.action[0].toUpperCase() + row.action.slice(1)}</span>
    <div class="log-main">
      <div class="log-head"><strong>${escapeHtml(row.label || "(no name)")}</strong> <span class="log-meta">${escapeHtml(where.join(" · "))}</span></div>
      ${logChangesHtml(row)}
    </div>
    <time class="log-time" datetime="${escapeHtml(row.at)}">${logTime(row.at)}<span>${escapeHtml(logWho(row.who))}</span></time>
  </li>`;
}

function renderLogHistory() {
  const card = $("log-card");
  if (!card) return;
  $("log-setup").classList.toggle("hidden", !logNeedsSql);
  $("log-controls").classList.toggle("hidden", logNeedsSql);
  if (logNeedsSql) { $("log-list").innerHTML = ""; $("log-more").classList.add("hidden"); return; }

  const text = logFilter.text.trim().toLowerCase();
  const byPageAndText = logRows.filter((r) => (logFilter.page === "all" || logPageOf(r) === logFilter.page) && (!text || logSearchText(r).includes(text)));
  const visible = byPageAndText.filter((r) => logFilter.type === "all" || r.action === logFilter.type);
  const countOf = (type) => (type === "all" ? byPageAndText.length : byPageAndText.filter((r) => r.action === type).length);

  $("log-type").innerHTML = LOG_TYPES.map(([key, label]) => `<button type="button" class="pill${logFilter.type === key ? " active" : ""}" data-type="${key}" aria-pressed="${logFilter.type === key}">${label} <span class="log-count">${countOf(key)}</span></button>`).join("");
  $("log-page").innerHTML = LOG_PAGES.map(([key, label]) => `<button type="button" class="pill${logFilter.page === key ? " active" : ""}" data-page="${key}" aria-pressed="${logFilter.page === key}">${label}</button>`).join("");

  let lastDay = "", html = "";
  for (const row of visible.slice(0, logShown)) {
    const day = logDayKey(row.at);
    if (day !== lastDay) { html += `<li class="log-day" role="presentation">${logDayTitle(row.at)}</li>`; lastDay = day; }
    html += logItemHtml(row);
  }
  $("log-list").innerHTML = html || `<li class="log-empty">${logRows.length ? "Nothing matches these filters." : `No changes in the last ${LOG_DAYS} days.`}</li>`;
  $("log-more").classList.toggle("hidden", visible.length <= logShown);
  $("log-more").textContent = `Show more (${visible.length - logShown} left)`;
}

async function loadLogHistory(force = false) {
  if (logLoading || (!force && Date.now() - logLoadedAt < LOG_STALE_MS)) return;
  logLoading = true;
  setStatus("log-status", "Loading...", false);
  const since = new Date(Date.now() - LOG_DAYS * 864e5).toISOString();
  const { data, error } = await client.from("change_log").select("*").gte("at", since).order("at", { ascending: false }).limit(LOG_MAX_ROWS);
  logLoading = false;
  if (error) {
    logNeedsSql = /change_log/i.test(error.message || "") || error.code === "42P01" || error.code === "PGRST205";   // the table is not there yet
    setStatus("log-status", logNeedsSql ? "" : "Could not load the log: " + (error.message || "unknown error"), !logNeedsSql);
  } else {
    logNeedsSql = false; logRows = data; logLoadedAt = Date.now(); logShown = LOG_PAGE_SIZE;
    setStatus("log-status", "", false);
  }
  renderLogHistory();
}

$("log-type").addEventListener("click", (e) => { const b = e.target.closest("[data-type]"); if (b) { logFilter.type = b.dataset.type; logShown = LOG_PAGE_SIZE; renderLogHistory(); } });
$("log-page").addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (b) { logFilter.page = b.dataset.page; logShown = LOG_PAGE_SIZE; renderLogHistory(); } });
$("log-search").addEventListener("input", (e) => { logFilter.text = e.target.value; logShown = LOG_PAGE_SIZE; renderLogHistory(); });
$("log-more").addEventListener("click", () => { logShown += LOG_PAGE_SIZE; renderLogHistory(); });
$("log-refresh").addEventListener("click", () => loadLogHistory(true));

// renderAdmin() (admin.js) calls this every time the Admin tab is drawn: draw what is known, and fetch again when it is a minute old.
function showLogHistory() {
  renderLogHistory();
  loadLogHistory();
}
