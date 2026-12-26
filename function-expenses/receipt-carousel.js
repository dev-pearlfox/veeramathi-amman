// The receipt box when the person has MORE than one receipt (owner request 26 Dec): the receipt shown stays in the middle, the previous and the next one peek in
// faded at its sides (about a fifth of each since 30 Dec), with round arrows and "2 / 3" under it. A tap on a peeking receipt, an arrow, or a swipe sideways moves to it.
// Which receipts there are comes from receipt-set.js. Everything else (the number box, WhatsApp, Print, Save, Cancel) works on the receipt in the middle, as
// before, and each receipt keeps its own state: a receipt already sent keeps its Cancel turned into Close when the clerk comes back to it, and Cancel (which
// takes back a payment just ticked) belongs to that new payment only; on the others the button reads Close.
// receipt.js calls start() when it opens a receipt and stop() when the box closes, and works without this file. Needs receipt.js's box and state, and
// renderReceiptBlob (receipt-image.js). Styles: receipt-carousel.css.

let rcSet = null;   // while the open box has several receipts: { items: [{ key, tr, undo, handedOut, kept }], index }
let rcParts = null;   // the pieces added to the box (built once): { preview, prev, next, nav, left, right, count }
let rcRun = 0;   // each start / stop makes the one before it out of date (its answer, when it comes, is ignored)
let rcBusy = false;   // a slide is running: the arrows wait for it to land
let rcGhost = null, rcGhostSide = "";   // the receipt that slid out, left at its side until the neighbour that now belongs there has its own picture
const rcPeekRun = { prev: 0, next: 0 };
const RC_SLIDE_MS = 250;

function rcBuild() {
  const preview = receiptBox.querySelector(".receipt-preview");
  preview.insertAdjacentHTML("afterbegin", '<img class="rc-peek rc-prev" alt="" aria-hidden="true" hidden /><img class="rc-peek rc-next" alt="" aria-hidden="true" hidden />');
  preview.insertAdjacentHTML("afterend", `<div class="rc-nav" hidden>
    <button type="button" class="rc-arrow rc-left" aria-label="Previous receipt">&#8249;</button>
    <span class="rc-count" role="status" aria-live="polite"></span>
    <button type="button" class="rc-arrow rc-right" aria-label="Next receipt">&#8250;</button>
  </div>`);
  // The same two arrows again INSIDE the picture frame, at its left and right edge (owner request 26 Dec; shown on desktop and tablet only, receipt-wide.css).
  preview.insertAdjacentHTML("beforeend", `<button type="button" class="rc-arrow rc-side rc-side-left" aria-label="Previous receipt">&#8249;</button>
    <button type="button" class="rc-arrow rc-side rc-side-right" aria-label="Next receipt">&#8250;</button>`);
  const nav = receiptBox.querySelector(".rc-nav");
  rcParts = { preview, prev: preview.querySelector(".rc-prev"), next: preview.querySelector(".rc-next"), nav, left: nav.querySelector(".rc-left"), right: nav.querySelector(".rc-right"), count: nav.querySelector(".rc-count") };
  rcParts.sideLeft = preview.querySelector(".rc-side-left"); rcParts.sideRight = preview.querySelector(".rc-side-right");
  rcParts.sideLeft.addEventListener("click", () => rcGo(-1));
  rcParts.sideRight.addEventListener("click", () => rcGo(1));
  rcParts.left.addEventListener("click", () => rcGo(-1));
  rcParts.right.addEventListener("click", () => rcGo(1));
  rcParts.prev.addEventListener("click", () => rcGo(-1));
  rcParts.next.addEventListener("click", () => rcGo(1));
  // A swipe sideways on the picture (the preview lets a vertical swipe scroll the box, receipt-carousel.css).
  let down = null;
  preview.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
  preview.addEventListener("pointercancel", () => { down = null; });
  preview.addEventListener("pointerup", (e) => {
    if (!down || !rcSet) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 2 * Math.abs(dy)) rcGo(dx < 0 ? 1 : -1);
  });
}

// The receipt on a side: drawn from that receipt's own details, shown faded (receipt-carousel.css). Each receipt's picture is kept (item.url) while the box is
// open, so going back and forth does not draw it again, and the one that slides into the middle is already there.
async function rcPeek(side, item) {
  const img = rcParts[side], mine = ++rcPeekRun[side], run = rcRun;
  img.hidden = !item;
  img.removeAttribute("src");
  if (!item) return;
  if (!item.url) {
    const blob = await renderReceiptBlob(receiptDetails(item.tr)).catch(() => null);   // a side picture that fails is just left out
    if (!blob || run !== rcRun) return;
    item.url = URL.createObjectURL(blob);
  }
  if (mine !== rcPeekRun[side]) return;
  img.src = item.url;
  if (rcGhost && side === rcGhostSide) img.decode().catch(() => {}).then(() => { if (mine === rcPeekRun[side]) rcDropGhost(); });   // the same picture, so the swap does not show
  else img.animate({ opacity: [0, "var(--rc-peek-opacity)"] }, 200);   // a new neighbour fades in
}

const rcDropGhost = () => { rcGhost?.remove(); rcGhost = null; };

// A copy of the middle picture, placed exactly over it (receipt-carousel.css: .rc-ghost).
function rcMakeGhost(mid) {
  const box = rcParts.preview, b = box.getBoundingClientRect(), m = mid.getBoundingClientRect(), ghost = new Image();
  ghost.className = "rc-ghost"; ghost.alt = ""; ghost.setAttribute("aria-hidden", "true");
  ghost.style.cssText = `left:${m.left - b.left - box.clientLeft}px;top:${m.top - b.top - box.clientTop}px;width:${m.width}px;height:${m.height}px`;
  ghost.src = mid.currentSrc;
  box.appendChild(ghost);
  return ghost;
}

function rcPaint() {
  const { items, index } = rcSet;
  rcParts.preview.classList.add("multi");
  rcParts.nav.hidden = false;
  rcParts.count.textContent = `${index + 1} / ${items.length}`;
  rcParts.left.disabled = index === 0;
  rcParts.right.disabled = index === items.length - 1;
  rcParts.sideLeft.disabled = rcParts.left.disabled; rcParts.sideRight.disabled = rcParts.right.disabled;
  rcPeek("prev", items[index - 1]);
  rcPeek("next", items[index + 1]);
}

// While a slide runs the heading and the number already belong to the NEW receipt but the buttons still act on the old one until the box has moved on,
// so they are switched off for those quarter of a second: a press (or a key) would otherwise print or send the wrong receipt.
function rcLock(on) {
  rcBusy = on;
  receiptBox?.querySelector(".receipt-actions")?.toggleAttribute("inert", on);
}

// The box moves on to the next (step 1) or previous (-1) receipt: the state, the texts, the number, the neighbours.
function rcMove(step) {
  const leaving = rcSet.items[rcSet.index];
  leaving.handedOut = receiptHandedOut; leaving.kept = receiptKept;   // what was done with this receipt is remembered for when the clerk comes back
  rcSet.index += step;
  const item = rcSet.items[rcSet.index];
  showReceipt(item.tr, item.undo, false);   // receipt.js
  receiptHandedOut = item.handedOut; receiptKept = item.kept;
  syncCancelButton();
  rcPaint();
  const pressed = step < 0 ? rcParts.left : rcParts.right;   // at the end of the line that arrow switches off, and the focus goes to the other one
  (pressed.disabled ? (step < 0 ? rcParts.right : rcParts.left) : pressed).focus({ preventScroll: true });
}

// A slide, one place along. Three pictures move together: the receipt in the middle slides out (as a copy, the ghost), the neighbour slides into the middle
// (the real middle <img> does this, already holding that neighbour's picture, while the neighbour's own small image is hidden), and the one on the far side
// slides out of sight. The slow part, the box moving on (rcMove draws pictures), runs only when they have landed, so it never stalls the slide, and it
// changes nothing that can be seen: the ghost stays at its side as the new neighbour until that neighbour's picture is ready (rcPeek drops it then).
// Without a picture on the side (still drawing, or it failed), or for people who asked their device for less motion, the box just moves on.
async function rcGo(step) {
  if (!rcSet || rcBusy) return;
  const to = rcSet.index + step;
  if (to < 0 || to >= rcSet.items.length) return;
  const side = step > 0 ? "next" : "prev", otherSide = step > 0 ? "prev" : "next";
  const incoming = rcParts[side], far = rcParts[otherSide], mid = receiptEl("receipt-img"), item = rcSet.items[to];
  if (!incoming.getAttribute("src") || !item.url || !mid.currentSrc || matchMedia("(prefers-reduced-motion: reduce)").matches) { rcMove(step); return; }
  rcLock(true);
  rcParts.count.textContent = `${to + 1} / ${rcSet.items.length}`;
  paintReceiptText(receiptDetails(item.tr));   // receipt.js: the heading and the number change as the slide starts, not when it lands
  const run = rcRun, centre = (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
  rcDropGhost();
  const dx = centre(incoming) - centre(mid);
  const ghost = rcGhost = rcMakeGhost(mid);
  rcGhostSide = otherSide;
  mid.src = item.url;   // under the ghost, so nothing shows yet
  await Promise.all([mid.decode(), ghost.decode()]).catch(() => {});
  const land = (moving) => { moving.forEach((a) => a.cancel()); incoming.style.visibility = ""; rcLock(false); };
  if (run !== rcRun) { rcDropGhost(); land([]); return; }
  incoming.style.visibility = "hidden";
  const go = (el, translate, opacity) => el.animate({ translate, ...(opacity && { opacity }) }, { duration: RC_SLIDE_MS, easing: "ease-in-out", fill: "both" });
  const peekOpacity = "var(--rc-peek-opacity)";
  const moving = [go(mid, [`${dx}px`, "0px"], [peekOpacity, 1]), go(far, ["0px", `${-dx}px`]), go(ghost, ["0px", `${-dx}px`], [1, peekOpacity])];
  await Promise.all(moving.map((a) => a.finished)).catch(() => {});
  const keep = moving.pop();   // the ghost keeps its place at the side (fill) until rcDropGhost
  land(moving);
  if (run === rcRun) rcMove(step); else { keep.cancel(); rcDropGhost(); }
}

async function rcStart(tr, undo) {
  rcStop();
  const run = rcRun;
  const set = await receiptSetFor(tr).catch(() => null);   // receipt-set.js; a failure only means no arrows
  if (!set || run !== rcRun) return;
  if (!rcParts) rcBuild();
  rcSet = {
    items: set.items.map((item, n) => ({ ...item, undo: n === set.index ? undo : null, handedOut: n === set.index && receiptHandedOut, kept: n === set.index && receiptKept })),
    index: set.index,
  };
  rcPaint();
}

function rcStop() {
  rcRun++;
  rcSet?.items.forEach((item) => item.url && URL.revokeObjectURL(item.url));
  rcSet = null;
  rcDropGhost();
  if (!rcParts) return;
  rcParts.preview.classList.remove("multi");
  rcParts.nav.hidden = true;
  ["prev", "next"].forEach((side) => { rcPeekRun[side]++; rcParts[side].hidden = true; rcParts[side].style.visibility = ""; rcParts[side].removeAttribute("src"); });
}

window.receiptCarousel = { start: rcStart, stop: rcStop, all: () => rcSet };   // all(): { items, index } while the box has several receipts, else null (receipt-all.js)
