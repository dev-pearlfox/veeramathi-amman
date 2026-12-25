// Draws the receipt as ONE picture (a PNG). The same picture is shown in the Send box, shared to WhatsApp, saved, and printed,
// so what is printed is exactly what the member receives. Used by receipt.js; needs formatMoney (money-format.js).
// Drawn on a <canvas> with the site fonts (Noto Sans Tamil / Poppins from the Google Fonts link in index.html).

const RECEIPT_W = 1080, RECEIPT_MIN_H = 1480;   // 1080 wide is WhatsApp's sweet spot; 1080x1480 is close to an A5 page. A long name makes it taller.
// The order, top to bottom (owner decision 26 Dec): the banner, the four temple lines, the Amma, then the title and the rows. (The first layout had the Amma
// right under the banner and the lines below her.)
const TEMPLE_TOP = 290, ART_TOP = 460, ART_H = 490;   // the first temple line's baseline, and the Amma's top edge and height
// Ganesha (left) and Murugan (right) stand beside the Amma like on the invitation's cover (owner request 25 Dec): GOD_H tall, their feet GOD_FEET_GAP above
// the Amma's feet, GOD_SIDE_GAP of cream between them and her.
// The tagline (குலதெய்வ வழிபாடு...) is the line under the three gods since 25 Dec (owner request); it was the second line of the orange banner. TAGLINE_BASELINE is
// how far its baseline is below the Amma's picture; TAGLINE_H is the room it adds (everything under it moves down by that much, through TEMPLE_H).
const TAGLINE = "குலதெய்வ வழிபாடு ! குலத்திற்கே மேம்பாடு !!", TAGLINE_BASELINE = 52, TAGLINE_H = 64;
const GOD_H = 270, GOD_FEET_GAP = 6, GOD_SIDE_GAP = 8;
const ART_TRIM = 30;   // how far the Amma picture and everything under it is pulled up towards the banner (owner request 26 Dec; was a 46px gap, now 16px)
// Room for the temple lines under the Amma picture; and from the top of the amount box down to the bottom of the picture (the box, then the Powered by capsule,
// then the border; it was 256). The amount in words used to sit above the box; since 25 Dec (owner request) it is the line UNDER the box, centred, between the
// box and the capsule (they would collide on one line). WORDS_BASELINE is how far its baseline is below the box's bottom edge (the tails of the p and y hang
// about 8px lower); WORDS_H is what the line adds to the height of a receipt that has one.
const AMOUNT_GAP = 30;   // the least space between the name and the amount in the box
const AMOUNT_END = "/-";   // after the amount in the box, as on the printed receipt book: ₹5,000/- (owner request 26 Dec)
const BOX_SIDE = 70;   // the amount box (and the capsule under it) sit 70px in from each side of the picture
const WORDS_BASELINE = 50, TEMPLE_H = 190 + TAGLINE_H, WORDS_H = 68, BOX_TO_BOTTOM = 240;
const ROW_H = 66, ROW_EXTRA_LINE_H = 42;   // one detail row, and what a second line of a long value adds
const RECEIPT_FONT = '"Noto Sans Tamil", Poppins, sans-serif';
const RECEIPT_COLOURS = { cream: "#fff8f1", ink: "#2a1a10", capsule: "#3b2515", muted: "#8a6f5c", line: "#f2ddc7", orange: "#ea580c", red: "#dc2626",
  bandEnd: "#d9480f" };   // the far end of the banner and amount box gradient: a deep orange, not red (owner chose option D, 26 Dec); `red` stays for the temple's name

// receipt-art.js (the Amma photo as a data: URL, 165 KB) is NOT in index.html any more: as a normal script it made the whole app wait for it
// at start. It loads here instead, once, in the quiet time after the page is ready (so the first receipt is still quick), or when the first
// receipt is made, whichever comes first. The version number is the same one index.html used to carry: change it here if the photo changes.
// It is found next to THIS file, not next to the page, so the Admin page's Receipt View (functions-dashboard/receipt-view.js) can draw receipts too.
const RECEIPT_ART_SRC = new URL("receipt-art.js?v=20261117a", document.currentScript.src).href;
const RECEIPT_GODS_SRC = new URL("receipt-gods.js?v=20261225a", document.currentScript.src).href;   // Ganesha and Murugan (owner request 25 Dec), the same way
const scriptsLoading = {};
function loadScriptOnce(src, what) {
  scriptsLoading[src] ??= new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = () => { delete scriptsLoading[src]; tag.remove(); reject(new Error(`Could not load the ${what}.`)); };
    document.head.appendChild(tag);
  });
  return scriptsLoading[src];
}
window.addEventListener("load", () => {
  const warmUp = () => Promise.all([loadScriptOnce(RECEIPT_ART_SRC, "Amma picture"), loadScriptOnce(RECEIPT_GODS_SRC, "pictures of Ganesha and Murugan")]).catch(() => {});   // a failure here is silent; making a receipt tries again and says so
  if (window.requestIdleCallback) requestIdleCallback(warmUp, { timeout: 4000 });
  else setTimeout(warmUp, 1500);
});

const loadDataImage = (dataUrl, what) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error(`Could not load the ${what}.`));
  img.src = dataUrl;
});
let receiptArtPromise = null, receiptGodsPromise = null;
function loadReceiptArt() {
  receiptArtPromise ??= loadScriptOnce(RECEIPT_ART_SRC, "Amma picture").then(() => loadDataImage(RECEIPT_ART_DATA_URL, "Amma picture"))   // receipt-art.js
    .catch((error) => { receiptArtPromise = null; throw error; });
  return receiptArtPromise;
}
// [Ganesha, Murugan] (receipt-gods.js)
function loadReceiptGods() {
  receiptGodsPromise ??= loadScriptOnce(RECEIPT_GODS_SRC, "pictures of Ganesha and Murugan")
    .then(() => Promise.all([loadDataImage(RECEIPT_GODS_DATA_URLS.ganesha, "picture of Ganesha"), loadDataImage(RECEIPT_GODS_DATA_URLS.murugan, "picture of Murugan")]))
    .catch((error) => { receiptGodsPromise = null; throw error; });
  return receiptGodsPromise;
}

// The PearlFox name for the foot of the picture (owner request 26 Dec): the same approved wordmark file the login gate shows (the version with the thin
// dark outline, made for a light background). A failure to load it must never stop a receipt, so it resolves to null and the foot is drawn as plain text.
const PEARLFOX_MARK_SRC = "../pearlfox-wordmark.webp?v=20261224a";
let pearlfoxMarkPromise = null;
const loadPearlfoxMark = () => (pearlfoxMarkPromise ??= new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => { pearlfoxMarkPromise = null; resolve(null); };   // null: try again next receipt
  img.src = PEARLFOX_MARK_SRC;
}));

// Canvas text needs the web fonts to be loaded already, or it silently draws in a fallback font.
const loadReceiptFonts = () => Promise.all([
  document.fonts.load(`800 40px ${RECEIPT_FONT}`, "ஸ்ரீ வீரமாத்தி"),
  document.fonts.load(`700 40px ${RECEIPT_FONT}`, "இரசீது"),
  document.fonts.load("800 40px Poppins", "₹ 0123456789"),
]);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Draws `text` at (x, y); shrinks the font until it fits in maxW, so a long name never runs off the picture.
function fitText(ctx, text, x, y, maxW, weight, startPx, family = RECEIPT_FONT) {
  let px = startPx;
  do { ctx.font = `${weight} ${px}px ${family}`; px -= 2; } while (ctx.measureText(text).width > maxW && px > 18);
  ctx.fillText(text, x, y);
}

// A value that fits on one line stays big. A long one (a name with two people in it) is split into two lines at the best space,
// and only shrunk if even that does not fit. Returns { lines, px }.
function valueLines(ctx, text, maxW) {
  const width = (t, px) => { ctx.font = `700 ${px}px ${RECEIPT_FONT}`; return ctx.measureText(t).width; };
  if (width(text, 38) <= maxW) return { lines: [text], px: 38 };
  const words = text.split(" ");
  for (let px = 36; px >= 24; px -= 2) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      const widest = Math.max(width(pair[0], px), width(pair[1], px));
      if (!best || widest < best.widest) best = { pair, widest };
    }
    if (best && best.widest <= maxW) return { lines: best.pair, px };
  }
  return { lines: [text], px: 24 };   // one very long word: fitText shrinks it
}

// The name in the orange amount box (the tab's name: தலைக்கட்டு வரி, திருப்பணி நன்கொடை...) is the same size on every receipt, 36px, the size தலைக்கட்டு வரி
// has always had (owner request 26 Dec; before, a long name was shrunk down to 20px). One that is wider than the column (LABEL_COL_W, which keeps it clear of
// the amount) goes onto two lines, split at the space that makes the two lines most even. One very long word is the only thing that is still shrunk.
const LABEL_PX = 36, LABEL_COL_W = 500;
function drawAmountLabel(ctx, text, x, boxY) {
  const width = (t) => { ctx.font = `800 ${LABEL_PX}px ${RECEIPT_FONT}`; return ctx.measureText(t).width; };
  const words = text.split(" ");
  let lines = [text];
  if (width(text) > LABEL_COL_W && words.length > 1) {
    lines = Array.from({ length: words.length - 1 }, (_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
      .reduce((best, pair) => (Math.max(...pair.map(width)) < Math.max(...best.map(width)) ? pair : best));
  }
  const baselines = lines.length === 1 ? [boxY + 74] : [boxY + 56, boxY + 98];   // the box is 120px tall: one line in the middle, two lines 42px apart
  lines.forEach((line, i) => fitText(ctx, line, x, baselines[i], LABEL_COL_W, 800, LABEL_PX));
  return x + Math.min(LABEL_COL_W, Math.max(...lines.map(width)));   // where the name ends, so the amount can keep clear of it
}

function drawReceipt(ctx, d, art, gods, mark, rows, words, height) {
  const C = RECEIPT_COLOURS, W = RECEIPT_W;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = C.cream;
  roundRect(ctx, 20, 20, W - 40, height - 40, 36); ctx.fill();
  ctx.strokeStyle = C.orange; ctx.lineWidth = 6; ctx.stroke();

  // header band
  const band = ctx.createLinearGradient(0, 0, W, 0);
  band.addColorStop(0, C.orange); band.addColorStop(1, C.bandEnd);
  ctx.save();
  roundRect(ctx, 23, 23, W - 46, 190, [33, 33, 0, 0]); ctx.clip();
  ctx.fillStyle = band; ctx.fillRect(0, 0, W, 220);
  ctx.restore();
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  fitText(ctx, "ஸ்ரீ வீரமாத்தி அம்மன் துணை", W / 2, 140, W - 120, 800, 66);   // alone in the band now, so in the middle of it

  ctx.save(); ctx.translate(0, -ART_TRIM);   // the Amma, the temple lines, the title and the rows move up together (restored before the amount box)

  // Amma
  // No white panel behind her (owner request 26 Dec): the photo has its own white background, so it is drawn with "multiply", which turns that white into
  // the cream of the card and leaves her colours as they are.
  const artW = ART_H * (art.naturalWidth / art.naturalHeight);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(art, (W - artW) / 2, ART_TOP, artW, ART_H);
  const [ganesha, murugan] = gods, godY = ART_TOP + ART_H - GOD_FEET_GAP - GOD_H, godW = (img) => GOD_H * (img.naturalWidth / img.naturalHeight);
  ctx.drawImage(ganesha, (W - artW) / 2 - GOD_SIDE_GAP - godW(ganesha), godY, godW(ganesha), GOD_H);   // the same "multiply": their white melts into the cream
  ctx.drawImage(murugan, (W + artW) / 2 + GOD_SIDE_GAP, godY, godW(murugan), GOD_H);
  ctx.restore();

  // the temple, as the printed receipt book has it (owner request 26 Dec): the community, the temple's name, the address
  ctx.fillStyle = C.ink;
  fitText(ctx, "சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்,", W / 2, TEMPLE_TOP, W - 160, 700, 34);
  fitText(ctx, "மும்முடியர்கள் குல தெய்வம்", W / 2, TEMPLE_TOP + 42, W - 160, 700, 34);
  ctx.fillStyle = C.red;
  fitText(ctx, "அருள்மிகு ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில்", W / 2, TEMPLE_TOP + 102, W - 120, 800, 46);
  ctx.fillStyle = C.muted;
  fitText(ctx, "பங்களா தோட்டம், ஒமலூர், சேலம் மாவட்டம்.", W / 2, TEMPLE_TOP + 148, W - 160, 700, 32);

  ctx.fillStyle = C.bandEnd;
  fitText(ctx, TAGLINE, W / 2, ART_TOP + ART_H + TAGLINE_BASELINE, W - 160, 700, 36);

  // title and the rows
  ctx.fillStyle = C.ink;
  fitText(ctx, "இரசீது / Receipt", W / 2, 840 + TEMPLE_H, W - 160, 800, 46);
  ctx.strokeStyle = C.orange; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W / 2 - 90, 864 + TEMPLE_H); ctx.lineTo(W / 2 + 90, 864 + TEMPLE_H); ctx.stroke();

  ctx.textAlign = "left";
  let rowY = 934 + TEMPLE_H;
  rows.forEach(({ label, lines, px }) => {
    ctx.fillStyle = C.muted; fitText(ctx, label, 90, rowY, 270, 700, 34);
    ctx.fillStyle = C.ink;
    lines.forEach((line, n) => fitText(ctx, line, 390, rowY + n * ROW_EXTRA_LINE_H, W - 390 - 90, 700, px));
    const lineY = rowY + (lines.length - 1) * ROW_EXTRA_LINE_H + 24;
    ctx.strokeStyle = C.line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(90, lineY); ctx.lineTo(W - 90, lineY); ctx.stroke();
    rowY += ROW_H + (lines.length - 1) * ROW_EXTRA_LINE_H;
  });
  ctx.restore();

  // the amount, under the last row (and never higher than the usual spot)
  const boxY = height - BOX_TO_BOTTOM - (words ? WORDS_H : 0), boxH = 120;
  ctx.fillStyle = band; roundRect(ctx, BOX_SIDE, boxY, W - 2 * BOX_SIDE, boxH, 28); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  const labelEnd = drawAmountLabel(ctx, d.title || "தலைக்கட்டு வரி", 110, boxY);   // the tab's name for a donation
  ctx.textAlign = "right";
  // full size unless it would come within AMOUNT_GAP of the name (a crore with a long name); then it shrinks to fit
  fitText(ctx, formatRupees(d.amount) + AMOUNT_END, W - 110, boxY + 82, W - 110 - labelEnd - AMOUNT_GAP, 800, 62, "Poppins, sans-serif");

  if (words) {   // the amount in words, centred under the box
    ctx.fillStyle = C.ink; ctx.textAlign = "center";
    fitText(ctx, words, W / 2, boxY + boxH + WORDS_BASELINE, W - 180, 700, 36);
  }
  drawPoweredBy(ctx, mark, height);
}

// The last line (it replaced the Tamil thank-you sentence): a dark brown capsule holding "Powered by" and the PearlFox name side by side, right-aligned under the amount box (owner request 26 Dec).
function drawPoweredBy(ctx, mark, height) {
  const label = "Powered by", gap = 14, markH = 44, capH = 60, padX = 30, midY = height - 72;
  const name = " PearlFox";   // the text stand-in, used only when the wordmark picture did not load
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = "600 28px Poppins, sans-serif";
  const labelW = ctx.measureText(label).width;
  ctx.font = "700 28px Poppins, sans-serif";
  const endW = mark ? gap + markH * (mark.naturalWidth / mark.naturalHeight) : ctx.measureText(name).width;
  const capW = padX * 2 + labelW + endW, capX = RECEIPT_W - BOX_SIDE - capW, x = capX + padX;   // its right edge is the amount box's right edge

  ctx.fillStyle = RECEIPT_COLOURS.capsule; roundRect(ctx, capX, midY - capH / 2, capW, capH, capH / 2); ctx.fill();   // a dark brown capsule (owner request 26 Dec), a step lighter than the receipt's ink; much lighter and the orange "Fox" melts into it. The text on it is white

  ctx.fillStyle = "#fff"; ctx.font = "600 28px Poppins, sans-serif"; ctx.fillText(label, x, midY);
  if (mark) ctx.drawImage(mark, x + labelW + gap, midY - markH / 2, endW - gap, markH);
  else { ctx.fillStyle = "#fff"; ctx.font = "700 28px Poppins, sans-serif"; ctx.fillText(name, x + labelW, midY); }
  ctx.textBaseline = "alphabetic";   // the rest of the picture is drawn on the baseline
}

// d: the details from receipt.js (name, place, festival, amount, receipt, date). Resolves to a PNG Blob.
async function renderReceiptBlob(d) {
  const [art, gods, mark] = await Promise.all([loadReceiptArt(), loadReceiptGods(), loadPearlfoxMark(), loadReceiptFonts()]);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const rows = [["இரசீது எண்", d.receipt], ["தேதி", d.date], ["பெயர்", d.name], ["வீட்டு முகவரி", d.place], ["விழா", d.festival]]
    .filter(([, value]) => value)
    .map(([label, value]) => ({ label, ...valueLines(ctx, value, RECEIPT_W - 390 - 90) }));
  const words = amountInWords(d.amount);   // amount-words.js; "" when there is nothing sensible to say
  const rowsEnd = 934 + TEMPLE_H - ART_TRIM - ROW_H + 24 + rows.reduce((sum, r) => sum + ROW_H + (r.lines.length - 1) * ROW_EXTRA_LINE_H, 0);
  const height = Math.max(RECEIPT_MIN_H, rowsEnd + 36 + (words ? WORDS_H : 0) + BOX_TO_BOTTOM);   // rows, a gap, the amount box, the words under it and the Powered by line
  canvas.width = RECEIPT_W; canvas.height = height;   // (resizing clears the canvas, so draw after it)
  drawReceipt(ctx, d, art, gods, mark, rows, words, height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the receipt."))), "image/png"));
}
