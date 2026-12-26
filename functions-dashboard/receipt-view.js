// Admin > Receipt View (owner request, 24 Dec 2026): a full-screen table of every person (Roll No., Tamil name, English name) and, in each row, a carousel of the
// receipts that person has in ONE function (picked with the buttons in the bar). Only looking: no WhatsApp, Print or Save. A receipt is a small picture; a tap
// opens it full size. Nothing is written anywhere.
//
// The pictures are the real receipts: renderReceiptBlob (function-expenses/receipt-image.js, the same drawing the Accounts page sends) with the details read from the
// database, never from an Accounts row. That file and amount-words.js load on the first Open only, so the Admin page stays light for everyone else.
// A person's receipts: the தலைக்கட்டு வரி when it is ticked (ledger_entries), then every paid line of income_entries whose roll_no is the person's Roll No. (or D-number),
// in the order of the Accounts tabs (INCOME_KINDS, then the function's fund collections). Rows are in the Address Directory's order (address-directory.js adCompare,
// adRollLabel: load that file first). Rows draw their pictures only when they scroll into view, one at a time, as small pictures (a full one is ~1 MB).

const RV_SCRIPTS = ["../function-expenses/amount-words.js?v=20261228a", "../function-expenses/receipt-image.js?v=20270102p"];
const RV_THUMB_W = 360;   // the width of a small picture; they show about 190px wide, so this stays sharp on a phone
const RV_HEAD_TITLE = "தலைக்கட்டு வரி";

let rvPeople = [];          // everybody (fetched when the view opens)
let rvFunctionId = null;
let rvRun = 0;              // each function pick / close makes the one before it out of date
const rvDetails = new Map();   // slide id -> the details renderReceiptBlob needs
const rvUrls = new Set();      // every object URL made, so they can all be let go
const rvQueue = [], rvSeen = new Set();   // slides waiting to be drawn; the carousels now on screen
let rvPumping = false, rvObserver = null, rvBigUrl = null;

const rvIsOpen = () => $("rv-overlay").classList.contains("open");
const rvFunction = () => functionsList.find((f) => f.id === rvFunctionId);

// ---------- loading ----------
let rvScriptsReady = null;
const rvLoadScript = (src) => new Promise((resolve, reject) => {
  const tag = document.createElement("script");
  tag.src = src;
  tag.onload = resolve;
  tag.onerror = () => reject(new Error("Could not load the receipt drawing."));
  document.head.appendChild(tag);
});
const rvLoadScripts = () => (rvScriptsReady ??= RV_SCRIPTS.reduce((chain, src) => chain.then(() => rvLoadScript(src)), Promise.resolve())
  .catch((error) => { rvScriptsReady = null; throw error; }));

// ---------- the receipts of each person ----------
// The Roll No. as Accounts matches it (all-payments.js payRollKey / shared.js rollText): the Roll No., or D + the donor number, in lower case.
const rvRollKey = (p) => String(p.roll_number ?? (p.donor_no ? `D${p.donor_no}` : "")).trim().toLowerCase();
const rvDate = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? ""); return m ? `${m[3]}/${m[2]}/${m[1]}` : ""; };

function rvReceiptsByPerson(fn, ledger, payments) {
  const kinds = [...INCOME_KINDS, ...fundCollections.filter((x) => x.function_id === fn.id).map((x) => ({ key: `fund:${x.id}`, label: x.title }))];
  const rank = new Map(kinds.map((k, i) => [k.key, i])), labels = new Map(kinds.map((k) => [k.key, k.label]));
  const ledgerOf = new Map(ledger.map((l) => [l.person_id, l]));
  const linesOf = new Map();
  payments.filter((r) => Number(r.amount) > 0 && rank.has(r.kind)).forEach((r) => {
    const key = String(r.roll_no).trim().toLowerCase();
    linesOf.set(key, [...(linesOf.get(key) ?? []), r]);
  });
  return new Map(rvPeople.map((p) => {
    const list = [];
    const head = ledgerOf.get(p.id);
    if (head?.santha_checked) {   // the amount is stored when it is ticked; an old row without it takes the function's price
      list.push({ id: `${p.id}|head`, title: RV_HEAD_TITLE, amount: Number(head.santha) || Number(fn.santha_amount) || 0, receipt: head.receipt_no,
        date: head.paid_on ? head.paid_on.split("-").reverse().join("/") : head.created_at ? new Date(head.created_at).toLocaleDateString("en-GB") : "" });   // the day it was ticked; an old row without one: the day the row was made
    }
    (linesOf.get(rvRollKey(p)) ?? [])
      .sort((a, b) => rank.get(a.kind) - rank.get(b.kind) || String(a.received_on ?? "").localeCompare(String(b.received_on ?? "")))
      .forEach((r) => list.push({ id: `${p.id}|${r.id}`, title: labels.get(r.kind), amount: Number(r.amount), receipt: r.receipt_no, date: rvDate(r.received_on) }));
    return [p.id, list];
  }));
}

// What renderReceiptBlob reads (the same fields as receipt.js receiptDetails). title "" = the default தலைக்கட்டு வரி.
const rvDetailOf = (p, fn, r) => ({ name: p.name || p.name_en || "", place: p.place || "", amount: r.amount, receipt: String(r.receipt ?? "").trim(),
  festival: functionLabel(fn), date: r.date, title: r.title === RV_HEAD_TITLE ? "" : r.title });

// ---------- drawing the table ----------
function rvSlideHtml(r, i, count) {
  const no = String(r.receipt ?? "").trim();
  return `<button type="button" class="rv-slide" data-id="${escapeHtml(r.id)}" data-state="idle" aria-label="Receipt ${i + 1} of ${count}: ${escapeHtml(r.title)}, ${escapeHtml(money(r.amount))}. Tap to enlarge.">
      <span class="rv-pic"><img alt="" /></span>
      <span class="rv-cap"><strong>${escapeHtml(r.title)}</strong><span>${escapeHtml(money(r.amount))} &middot; ${no ? `No. ${escapeHtml(no)}` : "No number"}</span></span>
    </button>`;
}
function rvCarouselHtml(list) {
  if (!list.length) return '<span class="rv-none">No receipt yet</span>';
  const arrows = list.length > 1;
  return `<div class="rv-car${arrows ? "" : " rv-solo"}">
    ${arrows ? '<button type="button" class="rv-arrow rv-prev" aria-label="Previous receipt" disabled>&#8249;</button>' : ""}
    <div class="rv-track">${list.map((r, i) => rvSlideHtml(r, i, list.length)).join("")}</div>
    ${arrows ? `<button type="button" class="rv-arrow rv-next" aria-label="Next receipt">&#8250;</button><span class="rv-count" role="status" aria-live="polite">1 / ${list.length}</span>` : ""}
  </div>`;
}
function rvRowHtml(p, list) {
  const roll = adRollLabel(p);
  // data-*: what the filter row (rvApplyFilter) looks at, lower-cased once here; data-count: this person's receipts
  return `<tr data-roll="${escapeHtml(adNorm(roll))}" data-names="${escapeHtml(adNorm(p.name) + " " + adNorm(p.name_en))}" data-count="${list.length}">
    <td class="rv-roll" data-label="Roll No.">${roll === "" ? "&mdash;" : escapeHtml(String(roll))}</td>
    <td class="rv-name" data-label="பெயர்">${escapeHtml(p.name || "")}</td>
    <td class="rv-name-en" data-label="English Name">${escapeHtml(p.name_en || "")}</td>
    <td class="rv-cell">${rvCarouselHtml(list)}</td>
  </tr>`;
}

function rvRender(fn, receipts) {
  rvDetails.clear();
  const rows = rvPeople.slice().sort(adCompare);
  let total = 0;
  $("rv-body").innerHTML = rows.map((p) => {
    const list = receipts.get(p.id) ?? [];
    total += list.length;
    list.forEach((r) => rvDetails.set(r.id, rvDetailOf(p, fn, r)));
    return rvRowHtml(p, list);
  }).join("");
  rvObserver?.disconnect();
  rvSeen.clear();
  rvQueue.length = 0;
  document.querySelectorAll("#rv-body .rv-car").forEach((car) => rvObserver.observe(car));
  rvApplyFilter();   // keeps what was typed when another function is picked, and writes the count
}

// ---------- the filter row under the header: Roll No. matches from the start (12 finds 12, 120...), the names (Tamil or English) anywhere in them ----------
// Both name boxes look at the Tamil AND the English name together (data-names), so either box takes either language; two boxes let you narrow with two words.
const RV_FILTERS = [["rv-f-roll", "roll", true], ["rv-f-name", "names", false], ["rv-f-name-en", "names", false]];   // [input id, row data key, from the start only]
function rvApplyFilter() {
  const wanted = RV_FILTERS.map(([id, key, start]) => ({ key, start, text: adNorm($(id).value) })).filter((f) => f.text);
  let people = 0, shown = 0, receipts = 0;
  document.querySelectorAll("#rv-body tr[data-count]").forEach((row) => {
    people++;
    const match = wanted.every((f) => f.start ? row.dataset[f.key].startsWith(f.text) : row.dataset[f.key].includes(f.text));
    row.hidden = !match;
    if (match) { shown++; receipts += Number(row.dataset.count); }
  });
  $("rv-nomatch").hidden = !people || shown > 0;
  if (people) $("rv-summary").textContent = wanted.length ? `${shown} of ${people} people, ${receipts} receipts` : `${people} people, ${receipts} receipts`;
}
document.querySelector("#rv-overlay .rv-filter").addEventListener("input", rvApplyFilter);
document.querySelector("#rv-overlay .rv-filter").addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !e.target.value) return;
  e.target.value = "";   // Escape in a filled box empties it; the view itself closes on the next Escape
  rvApplyFilter();
  e.stopPropagation();
});

// ---------- small pictures, drawn one at a time, only for rows on screen ----------
async function rvThumb(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = RV_THUMB_W;
  canvas.height = Math.round(bitmap.height * RV_THUMB_W / bitmap.width);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
}
async function rvPump(run) {
  if (rvPumping) return;
  rvPumping = true;
  while (rvQueue.length && run === rvRun) {
    const slide = rvQueue.shift();
    if (!slide.isConnected || slide.dataset.state !== "wait") continue;
    if (!rvSeen.has(slide.closest(".rv-car"))) { slide.dataset.state = "idle"; continue; }   // scrolled away while it waited: drawn when it comes back
    slide.dataset.state = "busy";
    try {
      const thumb = await rvThumb(await renderReceiptBlob(rvDetails.get(slide.dataset.id)));
      const url = URL.createObjectURL(thumb);
      rvUrls.add(url);
      slide.querySelector("img").src = url;
      slide.dataset.state = "done";
    } catch (error) {
      slide.dataset.state = "failed";
      slide.querySelector(".rv-pic").textContent = "Could not draw";
    }
  }
  rvPumping = false;
  if (rvQueue.length && run === rvRun) rvPump(run);
}
function rvWatch(entries) {
  entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) { rvSeen.delete(target); return; }
    rvSeen.add(target);
    target.querySelectorAll('.rv-slide[data-state="idle"]').forEach((slide) => { slide.dataset.state = "wait"; rvQueue.push(slide); });
  });
  rvPump(rvRun);
}

// ---------- the carousel: arrows, the count, a tap to enlarge ----------
function rvStepOf(track) {
  const slides = track.children;
  return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : slides[0].offsetWidth;
}
function rvSyncCar(track) {
  const car = track.closest(".rv-car");
  const last = track.children.length - 1;
  const index = Math.min(last, Math.max(0, Math.round(track.scrollLeft / rvStepOf(track))));
  const count = car.querySelector(".rv-count");
  if (count) count.textContent = `${index + 1} / ${last + 1}`;
  car.querySelector(".rv-prev")?.toggleAttribute("disabled", index === 0);
  car.querySelector(".rv-next")?.toggleAttribute("disabled", index === last);
}
$("rv-body").addEventListener("scroll", (e) => { if (e.target.classList?.contains("rv-track")) rvSyncCar(e.target); }, true);   // scroll does not bubble
$("rv-body").addEventListener("click", (e) => {
  const arrow = e.target.closest(".rv-arrow");
  if (arrow) {
    const track = arrow.closest(".rv-car").querySelector(".rv-track");
    track.scrollBy({ left: (arrow.classList.contains("rv-next") ? 1 : -1) * rvStepOf(track), behavior: prefersReducedMotion() ? "auto" : "smooth" });
    return;
  }
  const slide = e.target.closest(".rv-slide");
  if (slide) rvOpenBig(slide.dataset.id);
});

async function rvOpenBig(id) {
  const box = $("rv-big"), image = box.querySelector("img");
  image.removeAttribute("src");
  box.classList.add("waiting");
  box.hidden = false;
  box.querySelector(".rv-big-close").focus();
  const run = rvRun;
  try {
    const url = URL.createObjectURL(await renderReceiptBlob(rvDetails.get(id)));
    if (box.hidden || run !== rvRun) { URL.revokeObjectURL(url); return; }   // closed while it was being drawn
    rvBigUrl = url;
    image.src = url;
    box.classList.remove("waiting");
  } catch (error) {
    box.querySelector(".rv-big-wait").textContent = "Could not draw the receipt.";
  }
}
function rvCloseBig() {
  $("rv-big").hidden = true;
  $("rv-big").querySelector(".rv-big-wait").textContent = "Drawing the receipt...";
  if (rvBigUrl) { URL.revokeObjectURL(rvBigUrl); rvBigUrl = null; }
}

// ---------- the function buttons, opening, closing ----------
function rvRenderFunctionButtons() {
  $("rv-fns").innerHTML = invOrderedFunctions()   // oldest year first, like the Accounts buttons (invitation.js)
    .map((f) => `<button type="button" class="ad-toggle-btn" data-fn="${f.id}" aria-pressed="${f.id === rvFunctionId}">${escapeHtml(functionLabel(f))}</button>`).join("");
  const row = $("rv-fns"), on = row.querySelector('[aria-pressed="true"]');   // on a phone the row swipes sideways: bring the one on screen into view
  if (on) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - 12;
}
async function rvShow(functionId) {
  const run = ++rvRun, fn = functionsList.find((f) => f.id === functionId);
  rvFunctionId = functionId;
  rvRenderFunctionButtons();
  $("rv-summary").textContent = "";
  $("rv-body").innerHTML = '<tr><td colspan="4" class="rv-wait">Loading the receipts...</td></tr>';
  const [ledger, payments] = await Promise.all([
    rvLedger(functionId),
    fetchAll("income_entries", (q) => q.eq("function_id", functionId).neq("roll_no", "").order("id"), "id,kind,roll_no,amount,receipt_no,received_on"),
  ]);
  if (run !== rvRun) return;   // another function was picked, or the view was closed
  const error = ledger.error || payments.error;
  if (error) { $("rv-body").innerHTML = `<tr><td colspan="4" class="rv-wait rv-error">Could not load the receipts: ${escapeHtml(error.message)}</td></tr>`; return; }
  rvRender(fn, rvReceiptsByPerson(fn, ledger.data, payments.data));
}

// The head-tax rows of a function. paid_on (the day the box was ticked, supabase/migrate-paid-date.sql) is asked for first; a database without it answers with an
// error, and the rows are read again without it, so the view never stops working because the SQL has not been run yet.
async function rvLedger(functionId) {
  const read = (columns) => fetchAll("ledger_entries", (q) => q.eq("function_id", functionId).order("id"), columns);
  const columns = "id,person_id,santha,santha_checked,receipt_no,created_at";
  const withDay = await read(columns + ",paid_on");
  return withDay.error ? read(columns) : withDay;
}

async function openReceiptView() {
  const openButton = $("rv-open");
  openButton.disabled = true;
  setStatus("rv-status", "Loading...", false);
  try {
    await rvLoadScripts();
    const { data, error } = await fetchAll("people", (q) => q.order("id"), "id,name,name_en,member_group,roll_number,donor_no,place");
    if (error) throw error;
    rvPeople = data;
  } catch (error) {
    openButton.disabled = false;
    setStatus("rv-status", `Could not open the receipts: ${error.message}`, true);
    return;
  }
  openButton.disabled = false;
  setStatus("rv-status", "", false);
  const functions = invOrderedFunctions();
  if (!functions.length) { setStatus("rv-status", "Add a function first.", true); return; }
  $("rv-overlay").classList.add("open");
  document.body.classList.add("rv-open");
  $("rv-close").focus();
  rvObserver ??= new IntersectionObserver(rvWatch, { root: document.querySelector(".rv-scroll"), rootMargin: "200px 0px" });
  await rvShow(functions.some((f) => f.id === rvFunctionId) ? rvFunctionId : functions[functions.length - 1].id);   // the newest function, or the one looked at last
}

function closeReceiptView() {
  rvRun++;
  rvCloseBig();
  rvObserver?.disconnect();
  rvQueue.length = 0;
  rvSeen.clear();
  rvDetails.clear();
  $("rv-body").innerHTML = "";
  document.querySelectorAll("#rv-overlay .rv-f").forEach((box) => { box.value = ""; });
  $("rv-nomatch").hidden = true;
  rvUrls.forEach((url) => URL.revokeObjectURL(url));
  rvUrls.clear();
  rvPeople = [];
  $("rv-overlay").classList.remove("open");
  document.body.classList.remove("rv-open");
  $("rv-open").focus();
}

$("rv-open").addEventListener("click", openReceiptView);
$("rv-close").addEventListener("click", closeReceiptView);
$("rv-big").addEventListener("click", (e) => { if (e.target === $("rv-big") || e.target.closest(".rv-big-close")) rvCloseBig(); });   // the dark area or the x
$("rv-fns").addEventListener("click", (e) => {
  const button = e.target.closest("[data-fn]");
  if (button && button.dataset.fn !== rvFunctionId) rvShow(button.dataset.fn);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !rvIsOpen()) return;
  if (!$("rv-big").hidden) rvCloseBig(); else closeReceiptView();   // Escape first closes the big picture, then the view
});
