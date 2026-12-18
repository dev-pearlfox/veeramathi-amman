// Small pieces of UI used by both Overview and Explore.

// Fills the three hero tiles whose element ids start with `prefix` ("ov" or "ex"): வரவு, செலவு, மீதி. A negative
// balance (spent more than collected) turns the balance tile red.
function setHeroTiles(prefix, s) {
  $(prefix + "-income").textContent = money(s.income.total);
  $(prefix + "-expense").textContent = money(s.expense);
  $(prefix + "-balance").textContent = money(s.balance);
  $(prefix + "-balance-tile").classList.toggle("negative", s.balance < 0);
}

// The small tiles under the hero tiles, for the section whose element ids start with `prefix` ("ov" or "ex"; owner request 27 Dec: Explore shows the same
// cards as Overview). `s` is summarize() of the functions in `ids`; `mats` is the material rows of those functions. Total தலைக்கட்டு வரி, then one tile per INCOME_KINDS
// entry, then the material cost and the fund collections (these two are kept apart from வரவு). The carry-over of a later year is not in the all-years வரவு
// (it is last year's money), so its tile says so.
function setDetailTiles(prefix, s, ids, mats) {
  $(prefix + "-santha").textContent = money(s.income.santha);
  $(prefix + "-extra-tiles").innerHTML = INCOME_KINDS.map((k) => {
    const left = k.isCarryOver && s.income.carryNotCounted > 0;
    const value = (s.income.extra[k.key] || 0) + (left ? s.income.carryNotCounted : 0);
    return `<div class="tile"><div class="label">${escapeHtml(k.label)}${left ? " <small>(a later year's part is not in வரவு)</small>" : ""}</div><div class="value">${money(value)}</div></div>`;
  }).join("");
  $(prefix + "-material").textContent = money(mats.reduce((sum, m) => sum + Number(m.cost || 0), 0));
  $(prefix + "-fund-tiles").innerHTML = fundSummaries(ids).map(({ fund, f, total }) =>
    `<div class="tile"><div class="label">${escapeHtml(fund.title)} <small>(${f.year}, separate)</small></div><div class="value">${money(total)}</div></div>`).join("");
}

// Count-up (the landing and a tab slide): the tile numbers run from 0 to their value over COUNT_UP_MS, each starting when its block appears. The
// final text is put back exactly as it was. Skipped for people who ask their OS for less motion.
const COUNT_UP_MS = 1100;
function countUpNumbers(root) {
  if (!root || prefersReducedMotion()) return;
  root.querySelectorAll(".hero-tile .value, .tile .value").forEach((el) => {
    const finalText = el.textContent;
    const target = parseMoney(finalText);   // money-format.js
    if (!target) return;                    // a 0 has nowhere to count to
    const show = finalText.includes("₹") ? formatRupees : formatMoney;   // a tile that is not money (a count) keeps its plain number
    let shown = show(0);
    el.textContent = shown;
    const start = performance.now() + landingDelayMs(el);   // core.js: on the landing each block's numbers wait for its turn
    const step = (now) => {
      if (el.textContent !== shown) return;   // something else drew this tile meanwhile (a redraw, or a newer count): it wins
      const t = Math.min(Math.max((now - start) / COUNT_UP_MS, 0), 1);   // clamped: a frame's own time can be a hair before `start`
      shown = t < 1 ? show(Math.round(target * (1 - Math.pow(1 - t, 4)))) : finalText;   // easeOutQuart, like Chart.js
      el.textContent = shown;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

// A list of "label ... amount" rows, each with a bar showing its share of `total`. `tone` is "credit" (green) or
// "expense" (red). Rows with nothing in them are the caller's business to leave out.
function barList(items, total, tone) {
  if (!items.length) return `<p class="empty">Nothing recorded yet.</p>`;
  return items
    .map((i) => {
      const pct = total > 0 ? (i.amount / total) * 100 : 0;
      return `<div class="bar-row">
        <div class="bar-top"><span>${escapeHtml(i.label)}</span><span class="bar-amount">${money(i.amount)} <small>${pct.toFixed(0)}%</small></span></div>
        <div class="bar-track"><div class="bar-fill ${tone}" style="width:${pct.toFixed(1)}%"></div></div>
      </div>`;
    })
    .join("");
}

// செலவு lines as bar-list items: lines with the same description are added together, biggest first, empty ones
// skipped. `limit` keeps a chart readable (the printed page 11 has about 27 lines).
function expenseItems(expenses, limit = Infinity) {
  const byName = {};
  expenses.forEach((r) => {
    const label = (r.name || "").trim() || "(no description)";
    byName[label] = (byName[label] || 0) + Number(r.amount || 0);
  });
  return Object.entries(byName)
    .map(([label, amount]) => ({ label, amount }))
    .filter((i) => i.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

// A filter pill button. `attr` becomes the data attribute (data-year, data-fn, data-name...) the click handler reads.
const pill = (attr, value, label, active) =>
  `<button type="button" class="pill ${active ? "active" : ""}" data-${attr}="${escapeHtml(value)}" aria-pressed="${active}">${escapeHtml(label)}</button>`;

// Shows the "swipe sideways" hint above a table only when that table really is wider than its box (so: on phones,
// for wide tables). Hidden sections measure as 0 wide, so this runs again whenever a section is shown or the window
// is resized.
function syncSwipeHints() {
  document.querySelectorAll(".swipe-hint").forEach((hint) => {
    const wrap = hint.nextElementSibling;
    hint.classList.toggle("hidden", !(wrap && wrap.scrollWidth > wrap.clientWidth + 1));
  });
}
window.addEventListener("resize", syncSwipeHints);
