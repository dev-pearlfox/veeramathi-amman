// COUNTER PRINT, the blank form for the press (owner idea 28 Dec 2026; separate and removable, see RECEIPT_RULES.md "Counter print").
// The form is the colour receipt with EVERY changing word left out, so the press prints exactly the design the owner approved:
//   - the banner, Amma, Ganesha, Murugan, the temple lines, "இரசீது எண்", the table with its labels (தேதி, பெயர், முகவரி, விழா), the Powered by capsule: as on the receipt;
//   - empty value rows, no number, no words under the box, no copy label;
//   - the amount box: NOT a solid orange bar (black toner cannot be read on it) but a box with an orange border and the cream of the form inside.
// It calls the colour receipt's own drawReceipt (receipt-image.js) with empty details and does not change it. Needs receipt-image.js, counter-layout.js.

const COUNTER_FORM_SCALE = 2;   // 1680 x 2346 px for 100 x 139.6 mm: about 427 dpi, plenty for a press
const COUNTER_BOX_BORDER = 4;   // px of the picture, orange, around the empty amount box

function counterPaintEmptyBox(ctx) {
  const C = RECEIPT_COLOURS, P = COUNTER_PICTURE, W = COUNTER_PX.w;
  const top = P.tableTop + Object.values(P.rowHeights).reduce((a, b) => a + b, 0), bottom = top + P.boxH, tableH = bottom - P.tableTop;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, top - 1, W, P.boxH + 40); ctx.clip();   // only the box and what is just under it: nothing above is touched
  ctx.fillStyle = C.cream; ctx.fillRect(TABLE_X - 6, top - 1, W - 2 * TABLE_X + 12, P.boxH + 12);   // the solid orange (and the table border under it) goes
  ctx.lineWidth = COUNTER_BOX_BORDER; ctx.strokeStyle = C.orange;
  roundRect(ctx, TABLE_X, P.tableTop, W - 2 * TABLE_X, tableH, TABLE_RADIUS); ctx.stroke();   // the table's outline again, now in orange along the box (it only shows inside the clip)
  ctx.beginPath(); ctx.moveTo(TABLE_X, top); ctx.lineTo(W - TABLE_X, top); ctx.stroke();      // the top of the box
  ctx.restore();
}

// The blank form as a PNG Blob (100 x 139.6 mm).
async function counterBlankFormBlob() {
  const [art, gods, mark] = await Promise.all([loadReceiptArt(), loadReceiptGods(), loadPearlfoxMark(), loadReceiptFonts()]);
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  canvas.width = COUNTER_PX.w * COUNTER_FORM_SCALE; canvas.height = COUNTER_PX.h * COUNTER_FORM_SCALE;
  ctx.scale(COUNTER_FORM_SCALE, COUNTER_FORM_SCALE);
  const rows = ["தேதி", "பெயர்", "முகவரி", "விழா"].map((label) => ({ label, ...valueLines(ctx, "", VALUE_W, ROW_SLOTS[label]) }));
  drawReceipt(ctx, { name: "", place: "", festival: "", receipt: "", amount: 0, date: "" }, art, gods, mark, rows, [], COUNTER_PX.h);
  counterPaintEmptyBox(ctx);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the blank form."))), "image/png"));
}

async function counterDownloadBlankForm() {
  const url = URL.createObjectURL(await counterBlankFormBlob()), link = document.createElement("a");
  link.href = url; link.download = "counter-print-blank-form-100x140mm.png";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
