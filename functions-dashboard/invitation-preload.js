// Before the Color and Rich Festive print dialog opens: fetch the pictures that only the PRINT layout asks for, and show a progress bar while that takes time.
// Why: the golden frame pictures (cover-frame.jpg, parchment-frame.jpg), the gold corners and ornaments and the gift cards are CSS backgrounds inside @media print
// (invitation-festive.css, invitation-gifts.css). The browser does not download a picture until something uses it, so the FIRST print preview opened before they
// had arrived and showed the pages without their frame; the second time they were in the cache. Loading them first makes the first preview complete.
// Nothing is listed by hand: the web addresses are read out of the invitation style sheets themselves (a picture added to the CSS later is picked up by itself),
// plus the gift pictures written into the rows of page 10 (--pic). tests/invitation-preload.mjs guards that.
const INV_PRELOAD_LIMIT_MS = 20000;   // a lost picture or a dead connection must never keep the print waiting for ever: after this the print opens anyway
const INV_PRELOAD_SHOW_AFTER_MS = 250;   // already in the cache (the second print): the bar would only flash, so it appears only when the wait is noticeable
const invPrintPicturesKept = [];   // keeps the loaded pictures alive for the session, so the browser does not drop them again before the print uses them

// Every picture address in the invitation style sheets and in `root` (the gift rows' --pic), as full addresses, each once.
function invPrintPictureUrls(root) {
  const urls = new Set();
  const take = (text, base) => {
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)) if (!m[1].startsWith("data:")) urls.add(new URL(m[1], base).href);
  };
  for (const sheet of document.styleSheets) {
    if (!/invitation/.test(sheet.href || "")) continue;
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }   // a sheet the page may not read: skipped
    for (const rule of rules) take(rule.cssText, sheet.href);   // cssText includes the @media print blocks and every rule nested in them
  }
  for (const el of root.querySelectorAll('[style*="--pic"]')) take(el.getAttribute("style"), document.baseURI);
  return [...urls];
}

// Loads (and decodes) them all, reporting onProgress(done, total) after each one. A picture that fails counts as done: the print must not stall on it.
async function invPreloadPrintPictures(root, onProgress) {
  const urls = invPrintPictureUrls(root);
  let done = 0;
  onProgress(0, urls.length);
  const one = async (url) => {
    const img = new Image();
    await new Promise((resolve) => { img.onload = img.onerror = resolve; img.src = url; });
    await img.decode().catch(() => {});
    invPrintPicturesKept.push(img);
    onProgress(++done, urls.length);
  };
  await Promise.race([Promise.all(urls.map(one)), new Promise((resolve) => setTimeout(resolve, INV_PRELOAD_LIMIT_MS))]);
  return { total: urls.length, done };
}

// The whole step, with its bar (the #inv-prep box in index.html).
async function invPreparePrintPictures(root) {
  const box = $("inv-prep"), bar = $("inv-prep-bar"), text = $("inv-prep-text");
  const showTimer = setTimeout(() => box.classList.add("open"), INV_PRELOAD_SHOW_AFTER_MS);
  try {
    await invPreloadPrintPictures(root, (done, total) => {
      bar.max = Math.max(total, 1); bar.value = done;
      text.textContent = `Getting the pictures ready... ${done} of ${total}`;
    });
  } finally {
    clearTimeout(showTimer);
    box.classList.remove("open");
  }
}
