// The page rail: a column of round buttons on the left of the invitation preview, one for each page (or sheet) that is on screen. A click goes there, and the
// button of the page you are looking at is filled (owner, 30 Dec). It follows what is shown:
//  - the single pages: 1, 2, 3 ... (the booklet's page numbers);
//  - the printer's sheets: 1, 2, 3 ... (the sheet number; the hover text says which pages are on it, like "pages 2 | 11");
//  - a WhatsApp look: the booklet's page numbers, and "T" for the small thumbnail sheet that Rich Festive has in front (invitation-thumb.js).
// invitation.js keeps it up to date: invRailRender() makes the buttons again when the view changes, invRailMark(n) says which one is current (n counts from 1).
// The editing view marks it from invMarkCurrent; a look marks it from its own scroll, below.

let invRailCurrent = 1;

// The units the rail stands for: the pages of a look in #inv-share, else the pages or sheets of the editing view.
const invRailUnits = () => (invLook ? [...$("inv-share").children] : invUnits());

function invRailLabel(unit, index) {
  if (unit.classList.contains("inv-thumb")) return { text: "T", name: "The small thumbnail picture that WhatsApp shows for the file" };
  const pages = invPagesOf(unit).map((page) => page.dataset.page);
  if (!invLook && invSheetView) return { text: String(index + 1), name: `Sheet ${index + 1}, pages ${pages.join(" | ")}` };
  const number = pages[0] ?? String(index + 1);
  return { text: number, name: `Page ${number}` };
}

function invRailRender() {
  $("inv-rail").replaceChildren(...invRailUnits().map((unit, index) => {
    const { text, name } = invRailLabel(unit, index);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inv-rail-btn";
    button.dataset.n = String(index + 1);
    button.textContent = text;
    button.title = name;
    button.setAttribute("aria-label", name);
    return button;
  }));
  invRailMark(invRailCurrent);
}

function invRailMark(n) {
  invRailCurrent = n;
  const rail = $("inv-rail");
  for (const button of rail.children) {
    const on = Number(button.dataset.n) === n;
    button.classList.toggle("current", on);
    if (on) button.setAttribute("aria-current", "true"); else button.removeAttribute("aria-current");
  }
  const button = rail.children[n - 1];   // many pages: keep the current button in sight (the rail scrolls by itself, not the page behind it)
  if (!button) return;
  if (button.offsetTop < rail.scrollTop + 8) rail.scrollTop = button.offsetTop - 8;
  else if (button.offsetTop + button.offsetHeight > rail.scrollTop + rail.clientHeight - 8) rail.scrollTop = button.offsetTop + button.offsetHeight - rail.clientHeight + 8;
}

// A look is one column in #inv-share, scrolled smoothly to the page (the same gliding rule as the editing view, showInvitationPage).
function invRailGoToLook(n) {
  const box = $("inv-share"), unit = box.children[n - 1];
  if (!unit) return;
  invGliding = true;
  clearTimeout(invGlideTimer);
  invGlideTimer = setTimeout(() => { invGliding = false; }, 900);   // a safety net: "scrollend" normally ends it first
  invRailMark(n);
  box.scrollTo({ top: unit.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 14, behavior: "smooth" });
}

$("inv-rail").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-n]");
  if (!button) return;
  const n = Number(button.dataset.n);
  if (invLook) invRailGoToLook(n); else showInvitationPage(n, true);
});

// Scrolling a look moves the current mark (the editing view does it in invitation.js, invSyncCurrent).
let invLookSyncQueued = false;
const invSyncLook = () => {
  if (!invLook || invGliding) return;
  const box = $("inv-share"), nearest = box.scrollTop < 4 ? 1 : invNearestUnit(box, [...box.children]) + 1;   // at the very top it is the first sheet: the thumbnail strip is shorter than half the window, so the middle is already in page 1
  if (nearest !== invRailCurrent) invRailMark(nearest);
};
$("inv-share").addEventListener("scroll", () => {
  if (invLookSyncQueued) return;
  invLookSyncQueued = true;
  requestAnimationFrame(() => { invLookSyncQueued = false; invSyncLook(); });
}, { passive: true });
$("inv-share").addEventListener("scrollend", () => { invGliding = false; invSyncLook(); });
