// RULE BOOK: function-expenses/RECEIPT_RULES.md (a Heart Rule, HEART_LOGIC.md section 23). EVERY font size on the receipt is in the frozen table RECEIPT_SIZES below (owner decision 25 Dec): the same on every receipt, changed only when the owner says so.
// Draws the receipt as ONE picture (a PNG). The same picture is shown in the Send box, shared to WhatsApp, saved, and printed,
// so what is printed is exactly what the member receives. Used by receipt.js; needs formatMoney (money-format.js).
// Drawn on a <canvas> with the fonts kept in the project (receipt-fonts.js: Noto Sans Tamil and Poppins, weight 500), NOT the Google Fonts link in index.html, so the look never depends on the network.

// Every size is fixed (RECEIPT_SIZES). A value that is too long wraps onto another line (up to ROW_SLOTS, the rest is cut); it is not made smaller. The two cases that may go smaller are in
// amountBox: a long orange-box name (down to boxNameMin) and a crore amount (its digits); the Powered by capsule is a badge and keeps its own size (POWERED_BY).
const TEXT_WEIGHT = 500;   // ONE weight for every text on the receipt: medium, nothing bold (owner request 25 Dec: "remove all bold")
// The "Powered by PearlFox" capsule is FIXED (owner decision 25 Dec, a Heart Rule in RECEIPT_RULES.md rule 0): its own size, weight and place, which
// nothing else on the receipt (RECEIPT_SIZES, TEXT_WEIGHT, the layout above it) may change. Change it only when the owner asks for the capsule itself.
const POWERED_BY = Object.freeze({ px: 22, weight: 500, gap: 10, markH: 30, capH: 42, padX: 20, fromBottom: 54 });
// ALL the font sizes of the receipt picture, in ONE place (owner decision 25 Dec: "fix this font size as constant, it should not change on any type of receipt"; a Heart Rule).
// Frozen, and checked against a separate copy of these numbers by tests/receipt-fixed-sizes.mjs. Every text is drawn at exactly its size (drawFixed), never shrunk, with these three
// exceptions only (all chosen by the owner, 25 Dec): boxName may shrink to boxNameMin when too long for its room, a crore-size amount shrinks its digits (amountBox), and the English
// words shrink to stay on ONE line when the amount is about 60 thousand or more (wordsPx in drawReceipt; 24 at 99,999, 21 at 1,23,456). "Powered by" is POWERED_BY.px (22).
// With the real fonts the temple name does not fit at 46 (892px of 720px) nor the community line at 30 (861px of 770px): the sizes are the biggest the owner chose that fit.
const RECEIPT_SIZES = Object.freeze({
  bannerTop: 26,     // அருள்மிகு
  templeName: 36,    // ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில்
  templeAddress: 22, // the two address lines under the temple's name (the first starts பங்களா தோட்டம், காமராஜர் நகர்)
  community: 26,     // the two community lines
  tagline: 26,       // குலதெய்வ வழிபாடு ! குலத்திற்கே மேம்பாடு !!
  title: 36,         // இரசீது எண் - 1004
  tableLabel: 26,    // தேதி, பெயர், முகவரி, விழா
  tableValue: 26,    // the date, name, address and function
  boxName: 36,       // the income name in the orange box (it may shrink, never below boxNameMin)
  boxNameMin: 30,
  amount: 36,        // the amount in the orange box
  words: 26,         // the amount in English words
  copyLabel: 30,     // the A4 sheet's "Office copy" / "Member copy" label (receipt-sheet.js), not the picture itself
});
const { bannerTop: BANNER_TOP_PX, templeName: TEMPLE_NAME_PX, templeAddress: TEMPLE_ADDRESS_PX, community: COMMUNITY_PX, tagline: TAGLINE_PX, title: TITLE_PX, tableLabel: LABEL_PX, tableValue: VALUE_PX, boxName: BOX_NAME_PX, boxNameMin: BOX_NAME_MIN_PX, amount: AMOUNT_PX, words: WORDS_PX, copyLabel: COPY_LABEL_PX } = RECEIPT_SIZES;
const RECEIPT_W = 840, RECEIPT_MIN_H = 1100;   // compact (owner requests 25 Dec; it was 1080 x 1480, then 920 x 1300, WhatsApp's sweet spot and close to an A5 page). The size never changes (RECEIPT_RULES.md rule 000).
// The order, top to bottom (owner decision 26 Dec; changed 25 Dec): the banner (the temple's name and address, in white), the two community lines, the Amma
// with Ganesha and Murugan, the tagline, then the title and the rows. (The first layout had the Amma right under the banner and the lines below her.)
// The banner is BANNER_EXTRA taller since the address has two lines (owner request 27 Dec); the Amma gives the same room back, so the receipt stays 840 x 1173 (rule 000).
const BANNER_EXTRA = 28, BANNER_H = 150 + BANNER_EXTRA;
const TEMPLE_ADDRESS_LINES = ["பங்களா தோட்டம், காமராஜர் நகர், கோட்டமேட்டுப்பட்டி,", "ஒமலூர், சேலம் மாவட்டம் - 636455."];
const TEMPLE_TOP = 242 + BANNER_EXTRA, TEMPLE_LINE_H = 40, ART_TOP = 302 + BANNER_EXTRA, ART_H = 352 - BANNER_EXTRA;   // the first temple line's baseline, and the Amma's top edge and height
// Ganesha (left) and Murugan (right) stand beside the Amma like on the invitation's cover (owner request 25 Dec): GOD_H tall, their feet GOD_FEET_GAP above
// the Amma's feet, GOD_SIDE_GAP of cream between them and her.
// The tagline (குலதெய்வ வழிபாடு...) is the line under the three gods since 25 Dec (owner request); it was the second line of the orange banner. TAGLINE_BASELINE is
// how far its baseline is below the Amma's picture; TAGLINE_H is the room it adds (everything under it moves down by that much, through TEMPLE_H).
const TAGLINE = "குலதெய்வ வழிபாடு ! குலத்திற்கே மேம்பாடு !!", TAGLINE_BASELINE = 27, TAGLINE_H = 37;   // 27 / 37: the tagline sits 6px under the gods (owner request 25 Dec: "as close to the god"); everything under it moves up with it
const GOD_H = 204, GOD_FEET_GAP = 6, GOD_SIDE_GAP = 8;
const ART_TRIM = 30;   // how far the Amma picture and everything under it is pulled up towards the banner (owner request 26 Dec; was a 46px gap, now 16px)
// Room for the temple lines under the Amma picture; and from the BOTTOM of the amount box down to the bottom of the picture (BELOW_BOX: the Powered by capsule, then the border). The amount in words used to sit above the box; since 25 Dec (owner request) it is the line UNDER the box, centred, between the
// box and the capsule (they would collide on one line). WORDS_BASELINE is how far its baseline is below the box's bottom edge (the tails of the p and y hang
// about 8px lower); WORDS_H is what the line adds to the height of a receipt that has one.
const AMOUNT_GAP = 30;   // the least space between the name and the amount in the box
const AMOUNT_END = "\u2009/-";   // after the amount in the box, as on the printed receipt book, with a thin space (a half space) before the slash: ₹5,000 /- (owner request 26 Dec; TASKS 16b)
const W_INNER = RECEIPT_W - 2 * 60;   // the width of the amount box (and of the table): BOX_SIDE in from each side
const BOX_SIDE = 60;   // the amount box (and the capsule under it) sit 60px in from each side of the picture
// Where the title, its underline and the first row's baseline sit, before TEMPLE_H is added (tightened 25 Dec: they were 840 and 934).
const TITLE_Y = 811, ROWS_Y = 880;
const WORDS_LINE_H = 40, WORDS_BASELINE = 32, TEMPLE_H = ART_TOP + ART_H - 760 + TAGLINE_H, WORDS_H = 48, BELOW_BOX = 80;
const ROW_H = 48, ROW_EXTRA_LINE_H = 42;   // one detail row (it was 54 until 25 Dec, tightened to pay for the two-row name), and what a second line adds
// The SIZE IS FIXED (owner request 25 Dec: "the receipt layout should be same always, height or width should not grow"). So every row has a fixed number of line
// slots: the name ALWAYS has a two-line row (a one-line name sits in the middle of it), the others one line. Text that needs more is cut after the last line (not
// printed, no dots). The 18px the taller name row costs are taken from the Amma picture (ART_H 370 to 352) so the receipt stays 840 x 1173.
// Real data (228 members, 25 Dec, first column 200px): 177 names fit 1 line, 51 need 2, every place fits 1 line.
const ROW_SLOTS = { "தேதி": 1, "பெயர்": 2, "முகவரி": 1, "விழா": 1 };
const rowHeight = (r) => ROW_H + (ROW_SLOTS[r.label] - 1) * ROW_EXTRA_LINE_H;
// VALUE_X and VALUE_W are where the values start and how wide they may be.
// The rows sit in a table with four rounded corners (owner request 25 Dec): TABLE_X in from each side, the label column ends at LABEL_COL_END (a thin line, a pale tint behind the labels).
const ROW_INSET = 22;   // how far in from the table's edge every row's text starts (the labels, and the orange row's name and amount)
// The first column is as narrow as its longest label needs (முகவரி is 121px wide at 30px in the real Noto Sans Tamil; 200 made it shrink to 24): ROW_INSET each side of it (owner request 25 Dec: "compact the first column").
const TABLE_X = 60, TABLE_RADIUS = 26, LABEL_COL_END = 220, VALUE_X = LABEL_COL_END + 24, VALUE_W = RECEIPT_W - VALUE_X - TABLE_X - 24;   // 60 in = the same edges as the amount box (BOX_SIDE)
const RECEIPT_FONT = '"Receipt Tamil", "Receipt Poppins", sans-serif', RECEIPT_POPPINS = '"Receipt Poppins", sans-serif';   // the private names from receipt-fonts.js
const RECEIPT_FONTS_SRC = new URL("receipt-fonts.js?v=20270102a", document.currentScript.src).href;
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

// Canvas text needs the fonts to be loaded already, or it silently draws in a fallback font. They are the project's own files (receipt-fonts.js), loaded once.
const loadReceiptFonts = async () => { await loadScriptOnce(RECEIPT_FONTS_SRC, "receipt fonts"); await registerReceiptFonts(); };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Draws `text` at (x, y) at EXACTLY `px`: no shrinking, so the size is the same on every receipt.
function drawFixed(ctx, text, x, y, px, weight = TEXT_WEIGHT, family = RECEIPT_FONT) {
  ctx.font = `${weight} ${px}px ${family}`;
  ctx.fillText(text, x, y);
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
// (an address) goes onto as many lines as it needs. The size never changes (VALUE_PX). Returns { lines, px }.
function valueLines(ctx, text, maxW, maxLines) {
  const px = VALUE_PX;
  if (textWidth(ctx, text, px) <= maxW) return { lines: [text], px };
  const best = bestPair(ctx, text, px);
  return { lines: (best && best.widest <= maxW ? best.pair : wrapLines(ctx, text, maxW, px)).slice(0, maxLines), px };   // past maxLines: not printed
}

// The orange amount box (owner request 25 Dec): the name in it (the tab's name: தலைக்கட்டு வரி, திருப்பணி நன்கொடை...) and the amount are drawn at the same weight, and the box is ONE
// line tall, always BOX_H (the size is fixed, owner request 25 Dec). The name keeps its full size (BOX_NAME_PX, 36 since 25 Dec, the same as the amount) whenever it fits; only when it is too long for the
// room is the size reduced, one pixel at a time, just as far as needed, and never below BOX_NAME_MIN_PX (30) (owner decisions 25 Dec). The room is everything up to the amount minus
// AMOUNT_GAP of padding before the ₹, so it follows THIS receipt's amount. If it is still too wide at 30 the last words are not printed. This is the ONLY Tamil text that
// may be a size between 30 and 36 (RECEIPT_RULES.md rule 1).
const BOX_H = 72, NAME_MIN_ROOM = 400;   // the name always gets at least 400px: a huge amount (a crore) shrinks its digits instead of the name losing words
const labelWidth = (ctx, t, px = BOX_NAME_PX) => { ctx.font = `${TEXT_WEIGHT} ${px}px ${RECEIPT_FONT}`; return ctx.measureText(t).width; };
const amountText = (d) => formatRupees(d.amount) + AMOUNT_END;
const amountWidth = (ctx, d) => { ctx.font = `${TEXT_WEIGHT} ${AMOUNT_PX}px ${RECEIPT_POPPINS}`; return ctx.measureText(amountText(d)).width; };
function amountBox(ctx, d) {   // the name drawn in the box, its size, and the box's height (always BOX_H)
  const text = d.title || "தலைக்கட்டு வரி", room = Math.max(NAME_MIN_ROOM, RECEIPT_W - 2 * (TABLE_X + ROW_INSET) - amountWidth(ctx, d) - AMOUNT_GAP);
  let px = BOX_NAME_PX;
  while (px > BOX_NAME_MIN_PX && labelWidth(ctx, text, px) > room) px--;   // the same size as the amount if it fits, else only as much smaller as it needs
  const words = text.split(" ");
  while (words.length > 1 && labelWidth(ctx, words.join(" "), px) > room) words.pop();   // still too wide: the last words are not printed
  return { lines: [words.join(" ")], px, h: BOX_H };
}
// How far a row's text reaches above its first baseline and below its last one (the real ink, so digits and Tamil letters are both counted): what the text is
// centred by, up and down, in its row.
// The labels NEVER MOVE (owner request 25 Dec: "this both label also fixed, it never changes"): the centring uses the label and ONE fixed sample of value text
// (VALUE_REF: digits, a slash, g and j for the descenders, Tamil letters), not the person's actual text, so a label sits in the same place on every receipt.
const VALUE_REF = "03/01/2027 Tgjடுஜ்";
function rowInk(ctx, { label, px }) {
  const reach = (t, size) => { ctx.font = `${TEXT_WEIGHT} ${size}px ${RECEIPT_FONT}`; const m = ctx.measureText(t); return [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]; };
  const both = [reach(label, LABEL_PX), reach(VALUE_REF, px)];
  return { ascent: Math.max(...both.map((r) => r[0])), descent: Math.max(...both.map((r) => r[1])) };
}

// The amount in words: one line, or two (split at the best space) when it is wider than the box; and the room that block takes under the amount box.
function wordsLines(ctx, text) {
  return text ? [text] : [];   // ONE line, always (the size is fixed, owner request 25 Dec): English, not Tamil, so a long amount in words is drawn a little smaller (wordsPx below) instead of taking a second line
}
const wordsBlockH = () => WORDS_H;   // the room for the words is always there, so the size does not depend on the amount
// Draws the name's lines, centred up and down in the box; returns where the name ends, so the amount can keep clear of it. (+16 is half the digits' height.)
function drawAmountLabel(ctx, lines, x, boxY, boxH, px) {
  ctx.font = `${TEXT_WEIGHT} ${px}px ${RECEIPT_FONT}`;   // the amount's size, or smaller (down to 30) for a long name (RECEIPT_RULES.md rule 1)
  lines.forEach((line) => ctx.fillText(line, x, boxY + boxH / 2 + Math.round(px * 0.35)));
  return x + Math.max(...lines.map((t) => labelWidth(ctx, t, px)));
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
  roundRect(ctx, 23, 23, W - 46, BANNER_H, [33, 33, 0, 0]); ctx.clip();
  ctx.fillStyle = band; ctx.fillRect(0, 0, W, 200 + BANNER_EXTRA);
  ctx.restore();
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  // The banner holds the temple's name and its address (owner request 25 Dec; the name was a red line under the community lines, and the banner's own
  // "ஸ்ரீ வீரமாத்தி அம்மன் துணை" is gone). White on the orange; the address in the pale cream the tagline used to have.
  // Three rows (owner request 25 Dec): "அருள்மிகு" alone and smaller, then the name, then the address.
  drawFixed(ctx, "அருள்மிகு", W / 2, 62, BANNER_TOP_PX);
  drawFixed(ctx, "ஸ்ரீ வீரமாத்தி அம்மன் திருக்கோவில்", W / 2, 110, TEMPLE_NAME_PX);
  ctx.fillStyle = "#ffe8d4";
  TEMPLE_ADDRESS_LINES.forEach((line, i) => drawFixed(ctx, line, W / 2, 148 + i * 28, TEMPLE_ADDRESS_PX));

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
  drawFixed(ctx, "சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்,", W / 2, TEMPLE_TOP, COMMUNITY_PX);
  drawFixed(ctx, "மும்முடியர் குல தெய்வம்", W / 2, TEMPLE_TOP + TEMPLE_LINE_H, COMMUNITY_PX);

  ctx.fillStyle = C.bandEnd;
  drawFixed(ctx, TAGLINE, W / 2, ART_TOP + ART_H + TAGLINE_BASELINE, TAGLINE_PX);

  // title (owner request 25 Dec: "இரசீது எண் - 1004", the receipt number is in the title and no longer a table row; it was இரசீது / Receipt) and the rows
  ctx.fillStyle = C.ink;
  drawFixed(ctx, receiptTitle(d.receipt), W / 2, TITLE_Y + TEMPLE_H, TITLE_PX);
  const titleHalf = ctx.measureText(receiptTitle(d.receipt)).width / 2;   // drawFixed left its font on the context: the underline is as wide as the title
  ctx.strokeStyle = C.orange; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W / 2 - titleHalf, (TITLE_Y + 15) + TEMPLE_H); ctx.lineTo(W / 2 + titleHalf, (TITLE_Y + 15) + TEMPLE_H); ctx.stroke();

  ctx.textAlign = "left";
  const rowH = rowHeight;
  const tableTop = ROWS_Y + TEMPLE_H - 42, tableW = W - 2 * TABLE_X, tableH = rows.reduce((sum, r) => sum + rowH(r), 0);   // the first row's top is 42px above its baseline
  const { lines: labelLines, px: labelPx, h: boxH } = amountBox(ctx, d);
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
    const baseline = rowTop + (h - (ascent + descent)) / 2 + ascent;   // the same space above the text as below it (owner request 25 Dec): the label always sits here, so it never moves
    const firstLine = baseline - (lines.length - 1) * ROW_EXTRA_LINE_H / 2;   // the value (one line, or two) is centred round the same middle
    ctx.fillStyle = C.muted; fitText(ctx, label, TABLE_X + ROW_INSET, baseline, LABEL_COL_END - TABLE_X - ROW_INSET - 16, TEXT_WEIGHT, LABEL_PX);
    ctx.fillStyle = C.ink;
    lines.forEach((line, n) => fitText(ctx, line, VALUE_X, firstLine + n * ROW_EXTRA_LINE_H, VALUE_W, TEXT_WEIGHT, px));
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
  const labelEnd = drawAmountLabel(ctx, labelLines, TABLE_X + ROW_INSET, boxY, boxH, labelPx);
  ctx.textAlign = "right";
  // full size unless it would come within AMOUNT_GAP of the name (a crore with a long name); then it (digits, not Tamil) shrinks to fit
  fitText(ctx, amountText(d), W - TABLE_X - ROW_INSET, boxY + boxH / 2 + Math.round(AMOUNT_PX * 0.35), W - TABLE_X - ROW_INSET - labelEnd - AMOUNT_GAP, TEXT_WEIGHT, AMOUNT_PX, RECEIPT_POPPINS);

  ctx.fillStyle = C.ink; ctx.textAlign = "center";   // the amount in words (one or two lines), centred under the box
  const wordsPx = Math.floor(WORDS_PX * Math.min(1, W_INNER / Math.max(1, ...words.map((l) => textWidth(ctx, l, WORDS_PX)))));   // one size for both lines
  words.forEach((line, i) => fitText(ctx, line, W / 2, boxY + boxH + WORDS_BASELINE + i * WORDS_LINE_H, W_INNER, TEXT_WEIGHT, wordsPx));
  drawPoweredBy(ctx, mark, height);
  if (d.copyLabel) drawCopyLabel(ctx, d.copyLabel, height);
}

// The last line (it replaced the Tamil thank-you sentence): a dark brown capsule holding "Powered by" and the PearlFox name side by side, right-aligned under the amount box (owner request 26 Dec).
// The print-only copy label (owner request 25 Dec): "கோவில் நிர்வாகம் நகல்" or "உறுப்பினர் நகல்", left of the capsule on the same line, in the deep orange of the tagline.
// Drawn ONLY when the details carry `copyLabel`, which only the A4 sheet (receipt-sheet.js) sets; the stored, WhatsApp and Admin pictures never have it.
// It reads POWERED_BY only for the line it sits on and never changes the capsule. Tamil text rule 1 applies: COPY_LABEL_PX, never shrunk (it fits: see tests/receipt-sizes.mjs).
const COPY_LABEL_MAX_W = 380;   // from the row's left inset to well short of the capsule
function drawCopyLabel(ctx, label, height) {
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = RECEIPT_COLOURS.bandEnd;
  fitText(ctx, label, TABLE_X + ROW_INSET, height - POWERED_BY.fromBottom, COPY_LABEL_MAX_W, TEXT_WEIGHT, COPY_LABEL_PX);
  ctx.textBaseline = "alphabetic";
}

function drawPoweredBy(ctx, mark, height) {
  const { px, weight, gap, markH, capH, padX, fromBottom } = POWERED_BY, label = "Powered by", midY = height - fromBottom;
  const name = " PearlFox";   // the text stand-in, used only when the wordmark picture did not load
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = `${weight} ${px}px ${RECEIPT_POPPINS}`;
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
// Tamil one. A word that is not here stays as typed, so a name already typed in Tamil is never touched, and the year "- 2027" stays. Add a word here when a new
// kind of function appears.
const FUNCTION_WORDS_TA = { thai: "தை", aadi: "ஆடி", thiruvizha: "திருவிழா", thiruvila: "திருவிழா", pournami: "பௌர்ணமி", paramaripu: "பராமரிப்பு" };
// The callers send "name - year" (functionLabel in function-rules.js). When the name already ends with that year ("Pournami & Paramaripu 2027 - 2027") the dash and year are dropped, so the year prints once.
const withoutRepeatedYear = (text) => text.replace(/^(.*\b(\d{4})) - \2$/, "$1");
const tamilFunctionName = (name) => withoutRepeatedYear(String(name || "")).split(" ").map((w) => FUNCTION_WORDS_TA[w.toLowerCase()] || w).join(" ");

// d: the details from receipt.js (name, place, festival, amount, receipt, date). Resolves to a PNG Blob.
async function renderReceiptBlob(d) {
  const [art, gods, mark] = await Promise.all([loadReceiptArt(), loadReceiptGods(), loadPearlfoxMark(), loadReceiptFonts()]);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const rows = [["தேதி", d.date], ["பெயர்", d.name], ["முகவரி", d.place], ["விழா", tamilFunctionName(d.festival)]]
    .map(([label, value]) => ({ label, ...valueLines(ctx, value ?? "", VALUE_W, ROW_SLOTS[label]) }));
  const words = wordsLines(ctx, amountInWords(d.amount));   // amount-words.js; no lines when there is nothing sensible to say
  const rowsEnd = ROWS_Y + TEMPLE_H - ART_TRIM - 42 + rows.reduce((sum, r) => sum + rowHeight(r), 0);
  const height = Math.max(RECEIPT_MIN_H, rowsEnd + amountBox(ctx, d).h + wordsBlockH() + BELOW_BOX);   // rows, the amount box (the last row, no gap), the words under it and the Powered by line
  canvas.width = RECEIPT_W; canvas.height = height;   // (resizing clears the canvas, so draw after it)
  drawReceipt(ctx, d, art, gods, mark, rows, words, height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the receipt."))), "image/png"));
}
