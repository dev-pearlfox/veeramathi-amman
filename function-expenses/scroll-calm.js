// Members page: while the page is scrolling, the table ignores the mouse, so the row-hover highlight (style.css, `table.sheet tbody tr:hover`)
// is not repainted for every row that slides under the cursor. Measured: with ~100 rows (~900 inputs) that repaint cost ~7ms of main-thread
// work on EVERY scroll step; without it ~0.3ms. The highlight comes back 150ms after the scrolling stops. See `body.is-scrolling` in style.css
// (mouse devices only, a touch screen has no hover). Listener is passive and does one class change per scroll burst, not per scroll event.
(() => {
  let timer = 0;
  window.addEventListener("scroll", () => {
    if (!timer) document.body.classList.add("is-scrolling");
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = 0;
      document.body.classList.remove("is-scrolling");
    }, 150);
  }, { passive: true });
})();
