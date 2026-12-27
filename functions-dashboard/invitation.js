// Admin tab, "Invitation" card: pick a function (the accounts year to print), then Preview or Print the invitation
// booklet. The booklet itself is built by invitation-pages.js and styled by invitation.css; this file only wires the
// card, the full-screen preview and the print. renderInvitationCard() is called from renderAdmin() (admin.js).
//
// The booklet is built once per pick and kept while the preview is closed, so what was edited in it (every page is
// editable) is still there when it is reopened or printed. Picking a pill again builds it fresh from the latest data.

let invFunctionId = null;   // the picked function
let invBuiltFor = null;     // the function whose booklet is in #inv-sheets right now
let invPageNo = 1;          // what the preview shows, counted from 1: a page, or a sheet in sheet view (one at a time)
let invSheetView = false;   // sheet view: a whole 18 x 12 in sheet (two pages side by side, as in the printer's proof); otherwise one 9 x 12 in page
let invViewChosen = false;  // the Sheets / Pages button was pressed, so the preview no longer picks the view by the window's width
let invTextFitted = false;   // the titles and list names of the booklet in #inv-sheets have been fitted to one row

// The invitation is for the festival the year AFTER the accounts year (2026 accounts -> the January 2027 festival), so the
// card names each function by that festival year. The data itself (f.year) stays the accounts year.
const invFunctionLabel = (f) => functionLabel({ ...f, year: f.year + 1 });
const invOrderedFunctions = () => [...functionsList].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));   // oldest year first, like the Accounts pills
const invPickedFunction = () => functionsList.find((f) => f.id === invFunctionId);

function renderInvitationCard() {
  const funcs = invOrderedFunctions();
  if (!invPickedFunction()) { invFunctionId = null; invBuiltFor = null; }
  $("inv-pills").innerHTML = funcs
    .map((f) => `<button type="button" class="pill ${f.id === invFunctionId ? "active" : ""}" data-fn="${f.id}" aria-pressed="${f.id === invFunctionId}">${escapeHtml(invFunctionLabel(f))}</button>`)
    .join("");
  $("inv-preview").disabled = !invFunctionId;
  $("inv-hint").textContent = invFunctionId ? "" : funcs.length ? "Pick a function to enable Preview." : "Add a function first.";
}

function invEnsureBuilt() {
  if (invBuiltFor === invFunctionId) return;
  const f = invPickedFunction();
  const { sheets, pageCount } = buildInvitation(f);
  $("inv-sheets").innerHTML = sheets;
  $("inv-sheets").querySelectorAll(".inv-page").forEach((page) => page.style.setProperty("--o", page.dataset.page));   // page view: follow each other by page number
  $("inv-bar-title").textContent = `Invitation: ${invFunctionLabel(f)} (${pageCount} pages)`;
  invBuiltFor = invFunctionId;
  invTextFitted = false;
  showInvitationPage(1);
}

// The preview is one column of all the pages (or sheets) that scrolls smoothly, like a PDF in Chrome. Edits survive moving around and
// the print still gets the whole booklet. In page view the units are the pages in page number order; in sheet view they are the
// sheets in the printer's order (12|1, 2|11, 10|3, ...), like the pages of the proof PDF. "Current" is the unit nearest the middle
// of the window: the counter, Prev / Next and the green edit outline follow it as you scroll.
const invPagesOf = (unit) => (unit.matches(".inv-page") ? [unit] : [...unit.querySelectorAll(".inv-page")]);
const invUnits = () => invSheetView
  ? [...document.querySelectorAll("#inv-sheets .inv-sheet-wrap")]
  : [...document.querySelectorAll("#inv-sheets .inv-page")].sort((a, b) => Number(a.dataset.page) - Number(b.dataset.page));

function invMarkCurrent(n) {
  const units = invUnits();
  invPageNo = Math.min(Math.max(1, n), units.length);
  document.querySelectorAll("#inv-sheets .current").forEach((el) => el.classList.remove("current"));
  const unit = units[invPageNo - 1];
  unit?.classList.add("current");
  $("inv-page-pos").textContent = invSheetView
    ? `Sheet ${invPageNo} of ${units.length} (pages ${invPagesOf(unit).map((p) => p.dataset.page).join(" | ")})`
    : `Page ${invPageNo} of ${units.length}`;
  $("inv-prev").disabled = invPageNo === 1;
  $("inv-next").disabled = invPageNo === units.length;
}

// Scroll to the top of page / sheet n (smoothly when asked, e.g. the Next button; at once otherwise).
let invGliding = false, invGlideTimer = 0;   // while a smooth scroll runs, the counter already shows the target and ignores the passing pages
function showInvitationPage(n, smooth = false) {
  invMarkCurrent(n);
  const box = $("inv-sheets"), unit = invUnits()[invPageNo - 1];
  const top = unit.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 14;
  if (smooth) {
    invGliding = true;
    clearTimeout(invGlideTimer);
    invGlideTimer = setTimeout(() => { invGliding = false; }, 900);   // a safety net: "scrollend" below normally ends it first
  }
  box.scrollTo({ top, left: 0, behavior: smooth ? "smooth" : "instant" });
}

// The unit nearest the middle of the window is the current one.
function invSyncCurrent() {
  if (invGliding) return;
  const box = $("inv-sheets"), r = box.getBoundingClientRect(), middle = r.top + r.height / 2;
  const distance = (u) => { const b = u.getBoundingClientRect(); return b.top <= middle && b.bottom >= middle ? 0 : Math.min(Math.abs(b.top - middle), Math.abs(b.bottom - middle)); };
  const units = invUnits(), nearest = units.reduce((best, u, i) => (distance(u) < distance(units[best]) ? i : best), 0);
  if (nearest + 1 !== invPageNo) invMarkCurrent(nearest + 1);
}
let invSyncQueued = false;
$("inv-sheets").addEventListener("scroll", () => {
  if (invSyncQueued) return;
  invSyncQueued = true;
  requestAnimationFrame(() => { invSyncQueued = false; invSyncCurrent(); });
}, { passive: true });
$("inv-sheets").addEventListener("scrollend", () => { invGliding = false; invSyncCurrent(); });

// Switch between sheets and pages, staying on the page that was showing.
function setInvitationSheetView(on) {
  const units = invUnits();
  const pageNo = invPagesOf(units[invPageNo - 1])[0].dataset.page;
  invSheetView = on;
  $("inv-overlay").classList.toggle("sheet-view", on);
  $("inv-view-toggle").textContent = on ? "Show pages" : "Show sheets";
  invFitPage();
  showInvitationPage(invUnits().findIndex((u) => invPagesOf(u).some((p) => p.dataset.page === pageNo)) + 1);
}

// Each title box belongs on one row, and so does each name in a list. Text too long for its box gets a smaller font, just
// enough to fit; shorter ones keep the normal size (without this a long name and town is cut off with "..."). Needs the
// pages laid out (all are shown for a moment) and the Tamil font loaded, or the widths would be those of the fallback font.
async function invFitText() {
  if (invTextFitted) return;
  const box = $("inv-sheets");
  box.classList.add("inv-measuring");
  void box.offsetWidth;                // lay the pages out, which starts loading their fonts
  await document.fonts.ready;
  box.querySelectorAll(".inv-title").forEach((title) => {
    title.style.fontSize = "";
    const normal = parseFloat(getComputedStyle(title).fontSize);
    title.style.whiteSpace = "nowrap";
    title.style.maxWidth = "none";
    const room = title.parentElement.clientWidth, need = title.offsetWidth;
    title.style.whiteSpace = title.style.maxWidth = "";
    if (need > room) title.style.fontSize = `${((normal * room) / need) * 0.97}px`;
  });
  box.querySelectorAll(".inv-t td.name").forEach((cell) => {   // a one-row name cell: its text is wider than the cell
    cell.style.fontSize = "";
    const normal = parseFloat(getComputedStyle(cell).fontSize);
    if (cell.scrollWidth > cell.clientWidth) cell.style.fontSize = `${((normal * cell.clientWidth) / cell.scrollWidth) * 0.97}px`;
  });
  box.classList.remove("inv-measuring");
  invTextFitted = true;
}

// A page is 9 x 12 in (864 x 1152 px), a sheet 18 x 12 in; it is shrunk so the whole page (or sheet) fits the window (never enlarged).
// The zoom buttons and a two-finger pinch enlarge it from there (invZoomLevel times the fitted size, up to real size x 2); the box
// then scrolls. The level is any number from 1 (fitted) up: a pinch lands anywhere, the buttons step through INV_ZOOM_STEPS.
const INV_ZOOM_STEPS = [1, 1.5, 2, 3, 4];
const INV_SHEET_VIEW_MIN_WIDTH = 900;   // px: a narrower window opens the preview as single pages
let invZoomLevel = 1, invFit = 1;
const invMaxLevel = () => Math.max(1, Math.min(INV_ZOOM_STEPS[INV_ZOOM_STEPS.length - 1], Math.max(invFit, 2) / invFit));
function invFitPage() {
  const box = $("inv-sheets"), place = box.scrollHeight ? box.scrollTop / box.scrollHeight : 0;   // the pages change size: stay at the same place in the column
  invFit = Math.max(0.2, Math.min(1, (box.clientWidth - 24) / (INV.pageW * (invSheetView ? 2 : 1) * 96), (box.clientHeight - 28) / (INV.pageH * 96)));
  invZoomLevel = Math.min(Math.max(invZoomLevel, 1), invMaxLevel());
  document.documentElement.style.setProperty("--inv-zoom", String(invFit * invZoomLevel));
  $("inv-zoom-out").disabled = $("inv-zoom-fit").disabled = invZoomLevel < 1.001;
  $("inv-zoom-in").disabled = invZoomLevel > invMaxLevel() - 0.001;
  box.scrollTop = place * box.scrollHeight;
  $("inv-overlay").classList.toggle("zoomed", invZoomLevel > 1.001);   // zoomed in: the mouse can drag the page around (below), shown as a hand
}
// Zoom to `level`, keeping the spot at (px, py) (in the box's own window; default its middle) where it is on the screen.
function invSetZoom(level, px, py) {
  const box = $("inv-sheets");
  px ??= box.clientWidth / 2;
  py ??= box.clientHeight / 2;
  const fx = (box.scrollLeft + px) / box.scrollWidth, fy = (box.scrollTop + py) / box.scrollHeight;
  invZoomLevel = level;
  invFitPage();
  box.scrollLeft = fx * box.scrollWidth - px;
  box.scrollTop = fy * box.scrollHeight - py;
}
// The buttons and the mouse wheel zoom smoothly: they set a target and the size glides there, a quarter of the remaining way each
// frame (so it starts fast and settles gently), keeping the same spot under the pointer. A new target in mid-glide just moves the goal.
// Fingers (a two-finger pinch) must follow the fingers exactly, so they call invSetZoom directly and cancel any glide.
let invZoomGlide = null;   // { target, px, py } while gliding
const invClampZoom = (level) => Math.min(Math.max(level, 1), invMaxLevel());
function invZoomTo(level, px, py) {
  const running = invZoomGlide !== null;
  invZoomGlide = { target: invClampZoom(level), px, py };
  if (running) return;
  const step = () => {
    const glide = invZoomGlide;
    if (!glide) return;   // cancelled by a pinch
    if (Math.abs(glide.target / invZoomLevel - 1) < 0.002) { invZoomGlide = null; invSetZoom(glide.target, glide.px, glide.py); return; }
    invSetZoom(invZoomLevel * (glide.target / invZoomLevel) ** 0.25, glide.px, glide.py);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const invZoomGoal = () => invZoomGlide?.target ?? invZoomLevel;   // where a glide in progress is heading, so quick clicks add up
function invZoomBy(direction) {
  const from = invZoomGoal();
  invZoomTo(direction > 0
    ? INV_ZOOM_STEPS.find((s) => s > from + 0.001) ?? invMaxLevel()
    : [...INV_ZOOM_STEPS].reverse().find((s) => s < from - 0.001) ?? 1);
}

async function openInvitationPreview() {
  invEnsureBuilt();
  $("inv-overlay").classList.add("open");
  document.body.classList.add("inv-open");
  invZoomLevel = 1;
  invZoomGlide = null;
  if (!invViewChosen) setInvitationSheetView($("inv-overlay").clientWidth >= INV_SHEET_VIEW_MIN_WIDTH);   // a sheet is two pages wide: only on a wide window
  setInvitationEditing(false);   // always opens as view-only
  showInvitationPage(invPageNo);
  $("inv-bar-close").focus();
  await invFitText();
}

// Edit mode. The pages are view-only until Edit is pressed; then the bottom banner offers Save (keep the changes) or Cancel
// (put the booklet back as it was when Edit was pressed). Print, Edit and Close are off meanwhile, so an edit session always
// ends with one of the two.
let invEditing = false, invSnapshot = "";
function setInvitationEditing(on) {
  invEditing = on;
  $("inv-overlay").classList.toggle("editing", on);
  document.querySelectorAll("#inv-sheets .inv-page").forEach((p) => { p.contentEditable = on ? "true" : "false"; });
  ["inv-bar-edit", "inv-bar-download", "inv-bar-print", "inv-bar-close"].forEach((id) => { $(id).disabled = on; });
  invFitPage();   // the banner takes room from the page
}
function startInvitationEdit() {
  invSnapshot = $("inv-sheets").innerHTML;
  setInvitationEditing(true);
}
function cancelInvitationEdit() {
  $("inv-sheets").innerHTML = invSnapshot;
  invSnapshot = "";
  setInvitationEditing(false);
  showInvitationPage(invPageNo);   // the restored markup remembers the page it was on when Edit was pressed
}
function saveInvitationEdit() {
  invSnapshot = "";
  setInvitationEditing(false);
  window.getSelection().removeAllRanges();
}

function closeInvitationPreview() {
  $("inv-overlay").classList.remove("open");
  document.body.classList.remove("inv-open");
}

// Fonts load only once text is on screen, so the booklet is shown (print CSS) and the fonts are awaited before the
// print dialog opens; otherwise the first print could come out in a fallback font.
//
// Two ways to print, chosen in the Print chooser:
//  - "booklet": the sheets for the printer (two pages per 18 x 12 in sheet, in the printer's order), as usual;
//  - "share":   a PDF for WhatsApp: the pages one by one, in page order, 9 x 12 in each, with the Amman photo in colour;
//  - "festive": the same WhatsApp PDF in full colour (maroon and gold, invitation-festive.css), with a colour woman instead of the line drawing on page 11. The chooser calls it "Color";
//  - "trend":   the colour PDF with the golden temple-pillar frame on the cover (body.inv-trend, invitation-festive.css). The chooser calls it "Rich Festive".
//    (The code names are older than the chooser names: the owner swapped the labels on 15 Dec.)
//    The booklet's sheets are in printing order, so the pages are copied (edits included) in page order into #inv-share,
//    which only this print shows (invitation.css).
let invPrintBusy = false;
async function printInvitation(mode) {
  if (invPrintBusy) return;   // a second click while the pictures of the first are still coming would build the pages twice
  invPrintBusy = true;
  try { await invPrintNow(mode); } finally { invPrintBusy = false; }   // (window.print() returns when the dialog closes)
}

async function invPrintNow(mode) {
  const trend = mode === "trend";
  const festive = mode === "festive" || trend;   // the trend look is the festive look plus the new cover frame
  const share = mode === "share" || festive;
  invEnsureBuilt();
  await invFitText();
  const originalTitle = document.title;
  document.title = trend ? invShareFileName(invPickedFunction())   // Rich Festive: a nice name for WhatsApp (INV_TEXT.shareFileName)
    : `Invitation ${invFunctionLabel(invPickedFunction())}${share ? " WhatsApp" : ""}${festive ? " color" : ""}`;   // the browser's default PDF file name
  const bodyClasses = ["inv-printing", ...(share ? ["inv-sharing"] : []), ...(festive ? ["inv-festive"] : []), ...(trend ? ["inv-trend"] : [])];
  if (share) {
    $("inv-share").replaceChildren(...invPagesInOrder());   // no folding padding pages, so no empty pages and no gap in the numbers
    if (trend) $("inv-share").prepend(invThumbPage(invPickedFunction()));   // the picture WhatsApp shows for the file: sheet 1, 12 x 8 in (invitation-thumb.js)
    if (festive) {   // only the two colour prints show the colour woman at the bottom corners; the booklet and the plain WhatsApp PDF keep the line drawing
      for (const img of $("inv-share").querySelectorAll("img[data-photo]")) { img.src = img.dataset.photo; img.classList.add("inv-namaste-photo"); }
    }
  }
  if (festive) await invPreparePrintPictures($("inv-share"));   // the frame pictures and ornaments are CSS pictures of the print layout: fetched now, with a progress bar (invitation-preload.js), or the first preview lacks them
  document.body.classList.add(...bodyClasses);
  await document.fonts.ready;
  await Promise.all([...$("inv-share").querySelectorAll("img")].map((img) => img.decode().catch(() => {})));   // the colour photo must be ready
  await new Promise((resolve) => requestAnimationFrame(resolve));
  window.addEventListener("afterprint", () => {
    document.body.classList.remove(...bodyClasses);
    $("inv-share").replaceChildren();
    document.title = originalTitle;
  }, { once: true });
  window.print();
}

const invChooseOpen = () => $("inv-choose").classList.contains("open");
function openPrintChooser() {
  $("inv-choose").classList.add("open");
  $("inv-print-booklet").focus();
}
const closePrintChooser = () => { $("inv-choose").classList.remove("open"); $("inv-bar-print").focus(); };
function printAs(mode) {
  $("inv-choose").classList.remove("open");
  printInvitation(mode);
}

$("inv-pills").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-fn]");
  if (!btn) return;
  invFunctionId = btn.dataset.fn;
  invBuiltFor = null;   // a fresh build for every pick
  renderInvitationCard();
});
$("inv-preview").addEventListener("click", openInvitationPreview);
$("inv-view-toggle").addEventListener("click", () => { invViewChosen = true; setInvitationSheetView(!invSheetView); });
$("inv-bar-edit").addEventListener("click", startInvitationEdit);
$("inv-edit-cancel").addEventListener("click", cancelInvitationEdit);
$("inv-edit-save").addEventListener("click", saveInvitationEdit);
$("inv-bar-print").addEventListener("click", openPrintChooser);
$("inv-print-booklet").addEventListener("click", () => printAs("booklet"));
$("inv-print-share").addEventListener("click", () => printAs("share"));
$("inv-print-festive").addEventListener("click", () => printAs("festive"));
$("inv-print-trend").addEventListener("click", () => printAs("trend"));
$("inv-choose-cancel").addEventListener("click", closePrintChooser);
$("inv-choose").addEventListener("click", (e) => { if (e.target === $("inv-choose")) closePrintChooser(); });   // a click on the dark backdrop
$("inv-bar-close").addEventListener("click", closeInvitationPreview);
$("inv-zoom-out").addEventListener("click", () => invZoomBy(-1));
$("inv-zoom-in").addEventListener("click", () => invZoomBy(1));
$("inv-zoom-fit").addEventListener("click", () => invZoomTo(1));
$("inv-prev").addEventListener("click", () => showInvitationPage(invPageNo - 1, true));
$("inv-next").addEventListener("click", () => showInvitationPage(invPageNo + 1, true));
document.addEventListener("keydown", (e) => {
  if (!$("inv-overlay").classList.contains("open")) return;
  if (e.key === "Escape") { if (invChooseOpen()) closePrintChooser(); else if (!invEditing) closeInvitationPreview(); }   // while editing, only Save / Cancel leave
  else if (!invChooseOpen() && !e.target.closest(".inv-page") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) showInvitationPage(invPageNo + (e.key === "ArrowRight" ? 1 : -1), true);   // not while typing in a page
});
// Trackpad pinch (two fingers apart = zoom in, together = zoom out): Chrome and Firefox send it as a wheel event with ctrlKey set
// (so does Ctrl + mouse wheel); Safari sends gesture events instead (below). The spot under the fingers stays under them.
// A mouse wheel notch reports about 100 (a pinch about 1 to 20): each event counts for at most 40, so one notch is one step of about 1.5 times.
const invWheelZoom = (e) => {
  const box = $("inv-sheets"), r = box.getBoundingClientRect(), dy = Math.max(-40, Math.min(40, e.deltaY * (e.deltaMode === 1 ? 16 : 1)));
  invZoomTo(invZoomGoal() * Math.exp(-dy * 0.01), e.clientX - r.left, e.clientY - r.top);
};
let invGestureStart = 1;
$("inv-sheets").addEventListener("gesturestart", (e) => { e.preventDefault(); invZoomGlide = null; invGestureStart = invZoomLevel; });
$("inv-sheets").addEventListener("gesturechange", (e) => {
  e.preventDefault();
  const r = $("inv-sheets").getBoundingClientRect();
  invSetZoom(Math.min(Math.max(invGestureStart * e.scale, 1), invMaxLevel()), (e.clientX ?? r.width / 2 + r.left) - r.left, (e.clientY ?? r.height / 2 + r.top) - r.top);
});
// A plain wheel or trackpad scroll is left to the browser (smooth, one page flows into the next); only a pinch (ctrlKey) is ours.
$("inv-sheets").addEventListener("wheel", (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();   // stops the browser's own page zoom
  invWheelZoom(e);
}, { passive: false });
// Mouse drag: while zoomed in (and not editing) the page is held with the mouse and moved like a map: the pointer is a hand (open, closed
// while dragging; invitation.css). Mouse only: a finger already scrolls the box itself. The drag stops if the button is let go anywhere.
let invPan = null;
$("inv-sheets").addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.button !== 0 || invEditing || invZoomLevel < 1.001) return;
  const box = $("inv-sheets");
  invPan = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop };
  box.setPointerCapture(e.pointerId);
  box.classList.add("panning");
  e.preventDefault();   // no text selection while dragging
});
$("inv-sheets").addEventListener("pointermove", (e) => {
  if (!invPan) return;
  const box = $("inv-sheets");
  box.scrollLeft = invPan.left - (e.clientX - invPan.x);
  box.scrollTop = invPan.top - (e.clientY - invPan.y);
});
const invEndPan = () => { invPan = null; $("inv-sheets").classList.remove("panning"); };
$("inv-sheets").addEventListener("pointerup", invEndPan);
$("inv-sheets").addEventListener("pointercancel", invEndPan);
// Pinch: two fingers zoom the page like any phone (touch-action in invitation.css hands those touches to this code instead of
// the browser's own page zoom). The spot between the fingers stays under them.
let invPinch = null;
const invFingers = (e) => {
  const [a, b] = e.touches, r = $("inv-sheets").getBoundingClientRect();
  return { gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
};
$("inv-sheets").addEventListener("touchmove", (e) => {
  if (e.touches.length !== 2) { invPinch = null; return; }
  const f = invFingers(e);
  if (!invPinch) { invZoomGlide = null; invPinch = { gap: f.gap, level: invZoomLevel }; return; }
  e.preventDefault();
  invSetZoom(Math.min(Math.max(invPinch.level * (f.gap / invPinch.gap), 1), invMaxLevel()), f.x, f.y);
}, { passive: false });
$("inv-sheets").addEventListener("touchstart", () => { invPinch = null; }, { passive: true });
window.addEventListener("resize", () => { if ($("inv-overlay").classList.contains("open")) invFitPage(); });
