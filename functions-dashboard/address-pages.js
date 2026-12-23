// A4 pages for the Address Directory preview (owner request, 22 Dec 2026: both previews on A4 sheet size, as separate pages).
// The preview is built as real 210 x 297 mm sheets, one under another, and the print prints the very same sheets, so what is on screen is what comes out.
// How: every block (one card, or one row of two Post Address entries) is first drawn in the hidden #ad-measure, which has the page's text width; its height is
// read; then the blocks are packed onto pages from the top. A phone shows each sheet shrunk by CSS zoom to fit the width (the Invitation does the same).
// Needs core.js ($). The content of the blocks comes from address-directory.js.

const adOuterHeight = (element) => {
  const css = getComputedStyle(element);
  return element.offsetHeight + parseFloat(css.marginTop) + parseFloat(css.marginBottom);
};

// Draws the html pieces in the hidden box #boxId and returns one { html, height } per block, then empties the box. With asRows (the two-column Post Address
// grid) the entries that stand side by side (same top) are one block: a row is never split, and its height is the taller entry.
function adMeasure(boxId, htmls, asRows) {
  const box = $(boxId);
  box.innerHTML = htmls.join("");
  const blocks = [];
  [...box.children].forEach((element) => {
    const last = blocks.at(-1);
    if (asRows && last && last.top === element.offsetTop) {
      last.html += element.outerHTML;
      last.height = Math.max(last.height, adOuterHeight(element));
    } else {
      blocks.push({ top: element.offsetTop, html: element.outerHTML, height: adOuterHeight(element) });
    }
  });
  box.innerHTML = "";
  return blocks;
}

const AD_PAGE_SAFETY = 4;   // px kept free at the bottom of a page, so a rounding difference never pushes a block off the sheet
const AD_POST_SAFETY = 1;   // the Post Address sheets keep less: their probe is already the printed height, and every mm there is room for entries

// Packs the blocks onto pages (the heading takes room on the first one) and returns the html of all the sheets, each with "Page n of N".
function adPagesHtml(blocks, { available, headHeight, head, grid }) {
  const pages = [[]];
  const safety = grid ? AD_POST_SAFETY : AD_PAGE_SAFETY;
  let used = headHeight;
  blocks.forEach((block) => {
    if (used + block.height > available - safety && pages.at(-1).length) { pages.push([]); used = 0; }
    pages.at(-1).push(block.html);
    used += block.height;
  });
  return pages.map((htmls, index) => {
    const body = grid ? `<div class="ad-grid">${htmls.join("")}</div>` : htmls.join("");
    return `<section class="ad-page">${index === 0 ? head : ""}${body}<div class="ad-page-no">Page ${index + 1} of ${pages.length}</div></section>`;
  }).join("");
}

// A phone is narrower than a sheet: --ad-zoom shrinks the sheets to the width of the screen (never bigger than 1).
function adFitPages() {
  const scroll = document.querySelector(".ad-scroll");
  const room = scroll.clientWidth - 2 * parseFloat(getComputedStyle(scroll).paddingLeft);
  $("ad-overlay").style.setProperty("--ad-zoom", Math.min(1, room / $("ad-measure").offsetWidth));
}
