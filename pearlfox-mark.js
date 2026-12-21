// The small "Powered by PearlFox" mark (pearlfox-mark.css). One place for the markup and the picture addresses, used by:
// - every page that has an element with data-pf-foot: the mark is added as its LAST child (on screen, in the page flow, never over anything);
// - an element with data-pf-inline (the Admin page's bottom banner) gets the bare mark as its last child, next to its buttons;
// - the printouts, which ask for the markup with pearlfoxMarkHtml() (print-table.js: a header row of the table; missing-phones.js: the title block).
// The two pictures are loaded at once, so they are already there when the print dialog opens.
const PF_FILES = ["pearlfox-symbol.webp", "pearlfox-wordmark.webp"].map((name) => new URL(`${name}?v=20261224a`, document.currentScript.src).href);   // next to this script, whichever folder the page is in
PF_FILES.forEach((src) => { new Image().src = src; });

function pearlfoxMarkHtml() {
  const [symbol, wordmark] = PF_FILES;
  return `<span class="pf-mark"><span>Powered by</span><img class="pf-symbol" src="${symbol}" alt="" width="24" height="27"><img class="pf-wordmark" src="${wordmark}" alt="PearlFox" width="89" height="20"></span>`;
}

document.querySelectorAll("[data-pf-inline]").forEach((bar) => bar.insertAdjacentHTML("beforeend", pearlfoxMarkHtml()));
document.querySelectorAll("[data-pf-foot]").forEach((page) => {
  const foot = document.createElement("div");
  foot.className = "pf-foot";
  foot.innerHTML = pearlfoxMarkHtml();
  page.appendChild(foot);
});
