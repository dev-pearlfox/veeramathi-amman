// A real sideways scrollbar for the wide தலைக்கட்டு sheet and the வரவு / செலவு tables on phones (owner request, Heart Logic permission given). Styles: hbar.css.
//
// Why: a wide table scrolls sideways inside its own box, whose scrollbar sits at the bottom of the table, far down a long page, and phones hide
// it until you touch it. This bar is a child of the fixed footer (#totals-banner), sitting on its top edge, so it is always on screen. It scrolls the
// SAME box the finger scrolls: #sheet-tbody-wrap on the தலைக்கட்டு sheet, #income-tbody-wrap on Overview, the donation tabs and செலவு. Nothing about the
// tables, their widths or the pinned columns changes.
//
// It is derived from geometry, never switched on and forgotten: it is shown exactly while the table is wider than its frame. A tab switch, a resize or a
// hidden card all change those sizes, and the observers below measure again. CSS (hbar.css) limits it to phones. Self-contained: no hooks in other files.
(function () {
  const wraps = ["sheet-tbody-wrap", "income-tbody-wrap"].map((id) => document.getElementById(id));
  // Only one of the two is on screen at a time; the other is display: none, so its width is 0.
  const shown = () => wraps.find((w) => w.clientWidth > 0) ?? wraps[0];
  const bar = document.getElementById("hbar");
  const thumb = bar.querySelector(".hbar-thumb");
  const MIN_THUMB_PX = 44;   // a finger needs something to grab, however long the table is
  const PAGE_FRACTION = 0.9; // a tap on the empty track moves about one screen, keeping a little of the old view

  const overflow = () => { const w = shown(); return w.scrollWidth - w.clientWidth; };

  function sync() {
    const wrap = shown();
    const needed = overflow() > 1;
    document.body.classList.toggle("hbar-on", needed);
    if (!needed || !bar.clientWidth) return;   // no bar needed, or not a phone (the bar is display: none there)
    const track = bar.clientWidth;
    const thumbWidth = Math.max(MIN_THUMB_PX, (track * wrap.clientWidth) / wrap.scrollWidth);
    thumb.style.width = `${thumbWidth}px`;
    thumb.style.transform = `translateX(${((track - thumbWidth) * wrap.scrollLeft) / overflow()}px)`;
  }

  // Drag the thumb: the same distance as a fraction of the free track space is the same fraction of the table's overflow.
  let drag = null;
  thumb.addEventListener("pointerdown", (e) => {
    const wrap = shown();
    drag = { wrap, x: e.clientX, left: wrap.scrollLeft };
    thumb.setPointerCapture(e.pointerId);
    bar.classList.add("hbar-drag");
    e.preventDefault();
  });
  thumb.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const room = bar.clientWidth - thumb.offsetWidth;
    if (room > 0) drag.wrap.scrollLeft = drag.left + ((e.clientX - drag.x) * overflow()) / room;
  });
  const endDrag = () => { drag = null; bar.classList.remove("hbar-drag"); };
  thumb.addEventListener("pointerup", endDrag);
  thumb.addEventListener("pointercancel", endDrag);

  // A tap on the empty track pages toward it, like a standard scrollbar. (A tap on the thumb has the thumb as its target, so it is not this.)
  bar.addEventListener("pointerdown", (e) => {
    if (e.target !== bar) return;
    const wrap = shown();
    const direction = Math.sign(e.clientX - thumb.getBoundingClientRect().left);
    wrap.scrollBy({ left: direction * wrap.clientWidth * PAGE_FRACTION, behavior: "smooth" });
  });

  window.addEventListener("resize", sync);
  // The frame changes size when its card is shown or hidden; the table changes width when another tab's columns are drawn.
  const resizeObserver = new ResizeObserver(sync);
  for (const wrap of wraps) {
    wrap.addEventListener("scroll", sync, { passive: true });
    resizeObserver.observe(wrap);
    resizeObserver.observe(wrap.querySelector("table"));
  }
  sync();
})();
