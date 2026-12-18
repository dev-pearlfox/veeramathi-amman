// Helpers for head-follow.css: the pinned column header follows the rows' sideways scroll by CSS (601px and wider), not by a script.
// - --income-max: how far the rows can scroll sideways; the CSS animations (head-follow.css, sums-follow.css) travel exactly that far.
//   Measured again whenever the rows box or its table changes size (another tab, a rotated tablet, a resize).
// - headFollowedByCss(): true where the CSS does the following. app.js then skips its own scrollLeft copy for rows -> header.
// - headDrive(on): a finger on the header itself (app.js). The header scrolls natively and the rows follow it (as before), so the CSS slide is
//   switched off (body.head-drive) and the header is put at the rows' position in the same moment, which looks the same; when the finger has
//   gone, the slide takes over again and the header's own scroll goes back to 0.
const HEAD_FOLLOW_QUERY = "(min-width: 601px)";   // the same width as the @media in head-follow.css
const headFollowMedia = window.matchMedia(HEAD_FOLLOW_QUERY);
const headFollowedByCss = () => headFollowMedia.matches && CSS.supports("animation-timeline: scroll()") && CSS.supports("timeline-scope: --income-x");

function headDrive(on) {
  const rows = document.getElementById("income-tbody-wrap"), head = document.getElementById("income-thead-wrap");
  if (!headFollowedByCss()) return;
  document.body.classList.toggle("head-drive", on);
  head.scrollLeft = on ? rows.scrollLeft : 0;
}

function measureIncomeMax() {
  const rows = document.getElementById("income-tbody-wrap");
  document.documentElement.style.setProperty("--income-max", Math.max(0, rows.scrollWidth - rows.clientWidth));
}
(() => {
  const rows = document.getElementById("income-tbody-wrap");
  const resize = new ResizeObserver(measureIncomeMax);
  resize.observe(rows);
  resize.observe(rows.querySelector("table"));   // another tab's columns make the table wider or narrower
  measureIncomeMax();
  // A rotated tablet or a resized window can switch between the CSS and the script: hand the header over cleanly.
  headFollowMedia.addEventListener("change", () => {
    const head = document.getElementById("income-thead-wrap");
    document.body.classList.remove("head-drive");
    head.scrollLeft = headFollowedByCss() ? 0 : rows.scrollLeft;
    measureIncomeMax();
  });
})();
