// RULE BOOK: function-expenses/RECEIPT_RULES.md (a Heart Rule). Tamil text is 46px (TEXT_BIG) or 30px (TEXT_NORMAL), nothing else, and is never shrunk.
// Draws the receipt as ONE picture (a PNG). The same picture is shown in the Send box, shared to WhatsApp, saved, and printed,
// so what is printed is exactly what the member receives. Used by receipt.js; needs formatMoney (money-format.js).
// Drawn on a <canvas> with the site fonts (Noto Sans Tamil / Poppins from the Google Fonts link in index.html).

// Only two text sizes on the whole receipt (owner request 25 Dec): TEXT_BIG for the temple name, the title and the amount box, TEXT_NORMAL for everything else
// (the small Powered by capsule is a badge, not receipt text, and keeps its own size). A value that is too long wraps onto another line; it is not made smaller.
const TEXT_WEIGHT = 500;   // ONE weight for every text on the receipt: medium, nothing bold (owner request 25 Dec: "remove all bold")
// The "Powered by PearlFox" capsule is FIXED (owner decision 25 Dec, a Heart Rule in RECEIPT_RULES.md rule 0): its own size, weight and place, which
// nothing else on the receipt (TEXT_BIG, TEXT_NORMAL, TEXT_WEIGHT, the layout above it) may change. Change it only when the owner asks for the capsule itself.
const POWERED_BY = Object.freeze({ px: 22, weight: 500, gap: 10, markH: 30, capH: 42, padX: 20, fromBottom: 54 });
const TEXT_BIG = 46, TEXT_NORMAL = 30;   // (normal was 34; owner chose 30 on 25 Dec)
const RECEIPT_W = 840, RECEIPT_MIN_H = 1100;   // compact (owner requests 25 Dec; it was 1080 x 1480, then 920 x 1300, WhatsApp's sweet spot and close to an A5 page). A long name makes it taller.
// The order, top to bottom (owner decision 26 Dec; changed 25 Dec): the banner (the temple's name and address, in white), the two community lines, the Amma
// with Ganesha and Murugan, the tagline, then the title and the rows. (The first layout had the Amma right under the banner and the lines below her.)
const TEMPLE_TOP = 242, TEMPLE_LINE_H = 40, ART_TOP = 302, ART_H = 370;   // the first temple line's baseline, and the Amma's top edge and height
// Ganesha (left) and Murugan (right) stand beside the Amma like on the invitation's cover (owner request 25 Dec): GOD_H tall, their feet GOD_FEET_GAP above
// the Amma's feet, GOD_SIDE_GAP of cream between them and her.
// The tagline (குலதெய்வ வழிபாடு...) is the line under the three gods since 25 Dec (owner request); it was the second line of the orange banner. TAGLINE_BASELINE is
// how far its baseline is below the Amma's picture; TAGLINE_H is the room it adds (everything under it moves down by that much, through TEMPLE_H).
const TAGLINE = "குலதெய்வ வழிபாடு ! குலத்திற்கே மேம்பாடு !!", TAGLINE_BASELINE = 37, TAGLINE_H = 47;
const GOD_H = 204, GOD_FEET_GAP = 6, GOD_SIDE_GAP = 8;
const ART_TRIM = 30;   // how far the Amma picture and everything under it is pulled up towards the banner (owner request 26 Dec; was a 46px gap, now 16px)
// Room for the temple lines under the Amma picture; and from the BOTTOM of the amount box down to the bottom of the picture (BELOW_BOX: the Powered by capsule, then the border). The amount in words used to sit above the box; since 25 Dec (owner request) it is the line UNDER the box, centred, between the
// box and the capsule (they would collide on one line). WORDS_BASELINE is how far its baseline is below the box's bottom edge (the tails of the p and y hang
// about 8px lower); WORDS_H is what the line adds to the height of a receipt that has one.
const AMOUNT_GAP = 30;   // the least space between the name and the amount in the box
const AMOUNT_END = "/-";   // after the amount in the box, as on the printed receipt book: ₹5,000/- (owner request 26 Dec)
const W_INNER = RECEIPT_W - 2 * 60;   // the width of the amount box (and of the table): BOX_SIDE in from each side
const BOX_SIDE = 60;   // the amount box (and the capsule under it) sit 60px in from each side of the picture
// Where the title, its underline and the first row's baseline sit, before TEMPLE_H is added (tightened 25 Dec: they were 840 and 934).
const TITLE_Y = 811, ROWS_Y = 880;
const WORDS_PX = TEXT_NORMAL, WORDS_LINE_H = 40, WORDS_BASELINE = 32, TEMPLE_H = ART_TOP + ART_H - 760 + TAGLINE_H, WORDS_H = 48, BELOW_BOX = 80;
const ROW_H = 54, ROW_EXTRA_LINE_H = 42;   // one detail row, and what a second line of a long value adds
// VALUE_X and VALUE_W are where the values start and how wide they may be.
// The rows sit in a table with four rounded corners (owner request 25 Dec): TABLE_X in from each side, the label column ends at LABEL_COL_END (a thin line, a pale tint behind the labels).
const ROW_INSET = 22;   // how far in from the table's edge every row's text starts (the labels, and the orange row's name and amount)
const TABLE_X = 60, TABLE_RADIUS = 26, LABEL_COL_END = 268, VALUE_X = LABEL_COL_END + 24, VALUE_W = RECEIPT_W - VALUE_X - TABLE_X - 24;   // 60 in = the same edges as the amount box (BOX_SIDE)
const RECEIPT_FONT = '"Noto Sans Tamil", Poppins, sans-serif';
const RECEIPT_COLOURS = { cream: "#fff8f1", ink: "#2a1a10", capsule: "#3b2515", muted: "#7d6250", tableLine: "#e9c7a6", orange: "#ea580c",
  bandEnd: "#d9480f" };   // the far end of the banner and amount box gradient: a deep orange, not red (owner chose option D, 26 Dec)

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
  document.fonts.load(`${TEXT_WEIGHT} 40px ${RECEIPT_FONT}`, "ஸ்ரீ வீரமாத்தி இரசீது எண் - 1004"),
  document.fonts.load(`${TEXT_WEIGHT} 40px Poppins`, "₹ 0123456789"),
  document.fonts.load(`${POWERED_BY.weight} 40px Poppins`, "Powered by"),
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

// The width of `t` in the receipt font at `px`.
const textWidth = (ctx, t, px, weight = TEXT_WEIGHT) => { ctx.font = `${weight} ${px}px ${RECEIPT_FONT}`; return ctx.measureText(t).width; };
// The two lines that split `text` at the space that makes them most even, and the width of the wider one ({ pair, widest }; null when there is no space).
function bestPair(ctx, text, px, weight = TEXT_WEIGHT) {
  const words = text.split(" ");
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const widest = Math.max(...pair.map((t) => textWidth(ctx, t, px, weight)));
    if (!best || widest < best.widest) best = { pair, widest };
  }
  return best;
}
// Fills the lines word by word, as many as it takes.
function wrapLines(ctx, text, maxW, px, weight = TEXT_WEIGHT) {
  const lines = [];
  text.split(" ").forEach((word) => {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && textWidth(ctx, joined, px, weight) > maxW) lines.push(word); else if (lines.length) lines[lines.length - 1] = joined; else lines.push(word);
  });
  return lines;
}

// A value that fits on one line stays on one line. A long one (a name with two people in it) is split into two lines at the best space; one too long even for that
// (an address) goes onto as many lines as it needs. The size never changes (TEXT_NORMAL). Returns { lines, px }.
function valueLines(ctx, text, maxW) {
  const px = TEXT_NORMAL;
  if (textWidth(ctx, text, px) <= maxW) return { lines: [text], px };
  const best = bestPair(ctx, text, px);
  return { lines: best && best.widest <= maxW ? best.pair : wrapLines(ctx, text, maxW, px), px };
}

// The orange amount box (owner request 25 Dec): the name in it (the tab's name: தலைக்கட்டு வரி, திருப்பணி நன்கொடை...) and the amount are the SAME size and weight,
// AMOUNT_PX, and the box is only as tall as that needs: BOX_H for one line, BOX_H_TWO when a long name goes onto two lines. A name wider than the column
// (LABEL_COL_W, which keeps it clear of the amount) goes onto two lines, split at the space that makes the two lines most even. The name is never shrunk.
const AMOUNT_PX = TEXT_BIG, LABEL_COL_W = 400, BOX_H = 72, BOX_H_TWO = 122, AMOUNT_LINE_H = 50;
const labelWidth = (ctx, t) => { ctx.font = `${TEXT_WEIGHT} ${AMOUNT_PX}px ${RECEIPT_FONT}`; return ctx.measureText(t).width; };
function amountBox(ctx, d) {   // the name's lines and the box's height
  const text = d.title || "தலைக்கட்டு வரி", words = text.split(" ");
  let lines = [text];
  if (labelWidth(ctx, text) > LABEL_COL_W && words.length > 1) {
    lines = Array.from({ length: words.length - 1 }, (_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
      .reduce((best, pair) => (Math.max(...pair.map((t) => labelWidth(ctx, t))) < Math.max(...best.map((t) => labelWidth(ctx, t))) ? pair : best));
  }
  return { lines, h: lines.length === 1 ? BOX_H : BOX_H_TWO };
}
// How far a row's text reaches above its first baseline and below its last one (the real ink, so digits and Tamil letters are both counted): what the text is
// centred by, up and down, in its row.
function rowInk(ctx, { label, lines, px }) {
  const reach = (t, size) => { ctx.font = `${TEXT_WEIGHT} ${size}px ${RECEIPT_FONT}`; const m = ctx.measureText(t); return [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]; };
  const first = [reach(label, TEXT_NORMAL), reach(lines[0], px)], last = lines.length > 1 ? [reach(lines[lines.length - 1], px)] : first;   // the top is set by the first line, the bottom by the last
  return { ascent: Math.max(...first.map((r) => r[0])), descent: Math.max(...last.map((r) => r[1])) };
}

// The amount in words: one line, or two (split at the best space) when it is wider than the box; and the room that block takes under the amount box.
function wordsLines(ctx, text) {
  if (!text) return [];
  if (textWidth(ctx, text, WORDS_PX) <= W_INNER) return [text];
  const best = bestPair(ctx, text, WORDS_PX);
  return best ? best.pair : [text];
}
const wordsBlockH = (lines) => (lines.length ? WORDS_H + (lines.length - 1) * WORDS_LINE_H : 0);
// Draws the name's lines, centred up and down in the box; returns where the name ends, so the amount can keep clear of it. (+16 is half the digits' height.)
function drawAmountLabel(ctx, lines, x, boxY, boxH) {
  ctx.font = `${TEXT_WEIGHT} ${AMOUNT_PX}px ${RECEIPT_FONT}`;   // always the full size: Tamil is never shrunk (RECEIPT_RULES.md rule 1); the amount gives way instead
  lines.forEach((line, i) => ctx.fillText(line, x, boxY + boxH / 2 + 16 + (i - (lines.length - 1) / 2) * AMOUNT_LINE_H));
  return x + Math.max(...lines.map((t) => labelWidth(ctx, t)));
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
  roundRect(ctx, 23, 23, W - 46, 150, [33, 33, 0, 0]); ctx.clip();
  ctx.fillStyle = band; ctx.fillRect(0, 0, W, 200);
  ctx.restore();
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  // The banner holds the temple's name and its address (owner request 25 Dec; the name was a red line under the community lines, and the banner's own
  // "ஸ்ரீ வீரமாத்தி அம்மன் துணை" is gone). White on the orange; the address in the pale cream the tagline used to have.
  // Three rows (owner request 25 Dec): "அருள்மிகு" alone and smaller, then the name, then the address.
  fitText(ctx, "அருள்மிகு", W / 2, 62, W - 120, TEXT_WEIGHT, TEXT_NORMAL);
  fitText(ctx, "ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில்", W / 2, 110, W - 120, TEXT_WEIGHT, TEXT_BIG);
  ctx.fillStyle = "#ffe8d4";
  fitText(ctx, "பங்களா தோட்டம், ஒமலூர், சேலம் மாவட்டம்.", W / 2, 152, W - 140, TEXT_WEIGHT, TEXT_NORMAL);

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
  fitText(ctx, "சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்,", W / 2, TEMPLE_TOP, W - 70, TEXT_WEIGHT, TEXT_NORMAL);
  fitText(ctx, "மும்முடியர் குல தெய்வம்", W / 2, TEMPLE_TOP + TEMPLE_LINE_H, W - 70, TEXT_WEIGHT, TEXT_NORMAL);

  ctx.fillStyle = C.bandEnd;
  fitText(ctx, TAGLINE, W / 2, ART_TOP + ART_H + TAGLINE_BASELINE, W - 70, TEXT_WEIGHT, TEXT_NORMAL);

  // title (owner request 25 Dec: "இரசீது எண் - 1004", the receipt number is in the title and no longer a table row; it was இரசீது / Receipt) and the rows
  ctx.fillStyle = C.ink;
  fitText(ctx, receiptTitle(d.receipt), W / 2, TITLE_Y + TEMPLE_H, W - 160, TEXT_WEIGHT, TEXT_BIG);
  const titleHalf = ctx.measureText(receiptTitle(d.receipt)).width / 2;   // fitText left its font on the context: the underline is as wide as the title
  ctx.strokeStyle = C.orange; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W / 2 - titleHalf, (TITLE_Y + 15) + TEMPLE_H); ctx.lineTo(W / 2 + titleHalf, (TITLE_Y + 15) + TEMPLE_H); ctx.stroke();

  ctx.textAlign = "left";
  const rowH = (r) => ROW_H + (r.lines.length - 1) * ROW_EXTRA_LINE_H;
  const tableTop = ROWS_Y + TEMPLE_H - 42, tableW = W - 2 * TABLE_X, tableH = rows.reduce((sum, r) => sum + rowH(r), 0);   // the first row's top is 42px above its baseline
  const { lines: labelLines, h: boxH } = amountBox(ctx, d);
  const shapeH = tableH + boxH;   // the orange amount box is the LAST ROW of the table (owner request 25 Dec): one rounded outline round the rows and the box
  ctx.save();   // the table: white-ish card, tinted label column (clipped to the rounded shape), then the thin lines and the border
  roundRect(ctx, TABLE_X, tableTop, tableW, tableH, TABLE_RADIUS); ctx.clip();
  ctx.fillStyle = "#fffdfa"; ctx.fillRect(TABLE_X, tableTop, tableW, tableH);
  ctx.fillStyle = "#fdeedd"; ctx.fillRect(TABLE_X, tableTop, LABEL_COL_END - TABLE_X, tableH);
  ctx.restore();
  ctx.strokeStyle = C.tableLine; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(LABEL_COL_END, tableTop); ctx.lineTo(LABEL_COL_END, tableTop + tableH); ctx.stroke();
  let rowTop = tableTop;
  rows.forEach((row, i) => {
    const { label, lines, px } = row, h = rowH(row);
    const { ascent, descent } = rowInk(ctx, row);
    const baseline = rowTop + (h - (ascent + descent + (lines.length - 1) * ROW_EXTRA_LINE_H)) / 2 + ascent;   // the same space above the text as below it (owner request 25 Dec)
    ctx.fillStyle = C.muted; fitText(ctx, label, TABLE_X + ROW_INSET, baseline, LABEL_COL_END - TABLE_X - ROW_INSET - 16, TEXT_WEIGHT, TEXT_NORMAL);
    ctx.fillStyle = C.ink;
    lines.forEach((line, n) => fitText(ctx, line, VALUE_X, baseline + n * ROW_EXTRA_LINE_H, VALUE_W, TEXT_WEIGHT, px));
    rowTop += h;
    if (i < rows.length - 1) { ctx.beginPath(); ctx.moveTo(TABLE_X, rowTop); ctx.lineTo(W - TABLE_X, rowTop); ctx.stroke(); }   // not under the last row: the border is there
  });
  ctx.lineWidth = 3; roundRect(ctx, TABLE_X, tableTop, tableW, shapeH, TABLE_RADIUS); ctx.stroke();
  ctx.save();   // the orange row: touches the last row, square on top, round at the bottom, covers the border so it is flush with the table
  roundRect(ctx, TABLE_X - 1.5, tableTop - 1.5, tableW + 3, shapeH + 3, TABLE_RADIUS + 1.5); ctx.clip();
  ctx.fillStyle = band; ctx.fillRect(TABLE_X - 2, tableTop + tableH, tableW + 4, boxH + 2);
  ctx.restore();
  ctx.restore();

  const boxY = tableTop + tableH - ART_TRIM;   // the box's top is the table's bottom, whatever the rows are
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  const labelEnd = drawAmountLabel(ctx, labelLines, TABLE_X + ROW_INSET, boxY, boxH);
  ctx.textAlign = "right";
  // full size unless it would come within AMOUNT_GAP of the name (a crore with a long name); then it (digits, not Tamil) shrinks to fit
  fitText(ctx, formatRupees(d.amount) + AMOUNT_END, W - TABLE_X - ROW_INSET, boxY + boxH / 2 + 16, W - TABLE_X - ROW_INSET - labelEnd - AMOUNT_GAP, TEXT_WEIGHT, AMOUNT_PX, "Poppins, sans-serif");

  ctx.fillStyle = C.ink; ctx.textAlign = "center";   // the amount in words (one or two lines), centred under the box
  const wordsPx = Math.floor(WORDS_PX * Math.min(1, W_INNER / Math.max(1, ...words.map((l) => textWidth(ctx, l, WORDS_PX)))));   // one size for both lines
  words.forEach((line, i) => fitText(ctx, line, W / 2, boxY + boxH + WORDS_BASELINE + i * WORDS_LINE_H, W_INNER, TEXT_WEIGHT, wordsPx));
  drawPoweredBy(ctx, mark, height);
}

// The last line (it replaced the Tamil thank-you sentence): a dark brown capsule holding "Powered by" and the PearlFox name side by side, right-aligned under the amount box (owner request 26 Dec).
function drawPoweredBy(ctx, mark, height) {
  const { px, weight, gap, markH, capH, padX, fromBottom } = POWERED_BY, label = "Powered by", midY = height - fromBottom;
  const name = " PearlFox";   // the text stand-in, used only when the wordmark picture did not load
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = `${weight} ${px}px Poppins, sans-serif`;
  const labelW = ctx.measureText(label).width;
  const endW = mark ? gap + markH * (mark.naturalWidth / mark.naturalHeight) : ctx.measureText(name).width;
  const capW = padX * 2 + labelW + endW, capX = RECEIPT_W - BOX_SIDE - capW, x = capX + padX;   // its right edge is the amount box's right edge

  ctx.fillStyle = RECEIPT_COLOURS.capsule; roundRect(ctx, capX, midY - capH / 2, capW, capH, capH / 2); ctx.fill();   // a dark brown capsule (owner request 26 Dec), a step lighter than the receipt's ink; much lighter and the orange "Fox" melts into it

  ctx.fillStyle = "#fff"; ctx.fillText(label, x, midY);
  if (mark) ctx.drawImage(mark, x + labelW + gap, midY - markH / 2, endW - gap, markH);
  else ctx.fillText(name, x + labelW, midY);
  ctx.textBaseline = "alphabetic";   // the rest of the picture is drawn on the baseline
}

// The title: the label and the receipt number after a dash (just the label when there is no number yet).
const receiptTitle = (number) => (String(number || "").trim() ? `இரசீது எண் - ${String(number).trim()}` : "இரசீது எண்");

// The விழா row is always in Tamil (owner request 25 Dec), even when the function was named in English in Admin: each English word of the name is swapped for its
// Tamil one. A word that is not here stays as typed, so a name already typed in Tamil is never touched, and the year "(2027)" stays. Add a word here when a new
// kind of function appears.
const FUNCTION_WORDS_TA = { thai: "தை", aadi: "ஆடி", thiruvizha: "திருவிழா", thiruvila: "திருவிழா", pournami: "பௌர்ணமி", paramaripu: "பராமரிப்பு" };
const tamilFunctionName = (name) => String(name || "").split(" ").map((w) => FUNCTION_WORDS_TA[w.toLowerCase()] || w).join(" ");

// d: the details from receipt.js (name, place, festival, amount, receipt, date). Resolves to a PNG Blob.
async function renderReceiptBlob(d) {
  const [art, gods, mark] = await Promise.all([loadReceiptArt(), loadReceiptGods(), loadPearlfoxMark(), loadReceiptFonts()]);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const rows = [["தேதி", d.date], ["பெயர்", d.name], ["வீட்டு முகவரி", d.place], ["விழா", tamilFunctionName(d.festival)]]
    .filter(([, value]) => value)
    .map(([label, value]) => ({ label, ...valueLines(ctx, value, VALUE_W) }));
  const words = wordsLines(ctx, amountInWords(d.amount));   // amount-words.js; no lines when there is nothing sensible to say
  const rowsEnd = ROWS_Y + TEMPLE_H - ART_TRIM - 42 + rows.reduce((sum, r) => sum + ROW_H + (r.lines.length - 1) * ROW_EXTRA_LINE_H, 0);
  const height = Math.max(RECEIPT_MIN_H, rowsEnd + amountBox(ctx, d).h + wordsBlockH(words) + BELOW_BOX);   // rows, the amount box (the last row, no gap), the words under it and the Powered by line
  canvas.width = RECEIPT_W; canvas.height = height;   // (resizing clears the canvas, so draw after it)
  drawReceipt(ctx, d, art, gods, mark, rows, words, height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the receipt."))), "image/png"));
}
