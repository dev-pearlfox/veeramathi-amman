// WhatsApp for a person with SEVERAL receipts (owner request 30 Dec). When the receipt box has arrows (receipt-carousel.js), pressing WhatsApp first asks
// "This receipt only" or "All N receipts"; with one receipt nothing is asked and it works as before.
//   - receiptCountInBox(): how many receipts the open box has (1 when there are no arrows).
//   - allReceiptsBlobPromise(): ONE picture (a PNG) with every receipt of the person, one below the other, in the order of the arrows. It must be called
//     in the click itself (receipt.js sendReceiptOnWhatsApp hands the promise straight to the clipboard), so the pictures are asked for before any await.
//   - askWhichReceipts(box, onPick): the popup (showReceiptChoice, receipt-pick.js); onPick("one" | "all") runs in the button's own click.
//   - saveOtherReceipts(): after "All", every OTHER receipt of the person is filed on its own too (the one in the box is filed by receipt.js as always), each
//     with its own file name, in the Receipts folder (or Downloads when no folder was chosen). Needs a receipt number, like every saved copy.
// Each receipt keeps its own white margin, so they are simply stacked. A very tall stack is shrunk to fit ALL_RECEIPTS_MAX_PX (a phone's canvas has a size limit).
// Loaded after receipt.js, receipt-carousel.js, receipt-pick.js and receipt-duplicate.js (otherReceiptClashes). Needs receiptBlobPromise, receiptDetails (receipt.js) and renderReceiptBlob (receipt-image.js).
const ALL_RECEIPTS_MAX_PX = 15000;

const receiptCountInBox = () => window.receiptCarousel?.all()?.items.length ?? 1;

function allReceiptsBlobPromise() {
  const set = window.receiptCarousel.all();
  // asked for now, in this very moment: the middle one is the picture the box already has, the others are drawn from their own rows
  const pictures = set.items.map((item, n) => (n === set.index ? receiptBlobPromise : renderReceiptBlob(receiptDetails(item.tr))));
  return (async () => {
    const bitmaps = await Promise.all(pictures.map((p) => p.then((blob) => createImageBitmap(blob))));
    const width = Math.max(...bitmaps.map((b) => b.width));
    const scale = Math.min(1, ALL_RECEIPTS_MAX_PX / bitmaps.reduce((sum, b) => sum + b.height, 0));
    const heights = bitmaps.map((b) => Math.round(b.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = heights.reduce((a, b) => a + b, 0);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    let y = 0;
    bitmaps.forEach((bitmap, n) => { ctx.drawImage(bitmap, 0, y, Math.round(bitmap.width * scale), heights[n]); y += heights[n]; bitmap.close?.(); });
    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the receipts."))), "image/png"));
  })();
}

// A number another line already has (receipt-duplicate.js otherReceiptClashes) takes "All" away, with the reason: nothing leaves the page with a repeated number.
// The check comes BEFORE the popup; the popup's own buttons are fresh clicks, so the copy and the WhatsApp tab still come right after a click.
async function askWhichReceipts(box, onPick) {
  const clashes = await otherReceiptClashes();
  showReceiptChoice(box, "Send which receipts?", [
    { label: "This receipt only", value: "one" },
    ...(clashes.length ? [] : [{ label: `All ${receiptCountInBox()} receipts (one picture)`, value: "all" }]),
  ], onPick, clashes.length ? [...clashes, "Change that number, then \"All receipts\" is possible again."] : []);
}

// One receipt, filed on its own: into the Receipts folder, else an ordinary download.
async function fileOneReceipt(d) {
  const blob = await renderReceiptBlob(d), name = receiptFileName(d);
  const folder = await saveReceiptToFolder(blob, name);   // "" when no folder was chosen; throws when the chosen one cannot be written
  if (!folder) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  return folder;
}

async function saveOtherReceipts() {
  const set = window.receiptCarousel.all();
  if (!set) return;
  try {
    for (const [n, item] of set.items.entries()) {
      if (n === set.index || item.kept) continue;
      const d = receiptDetails(item.tr);
      if (!d.receipt) continue;   // never a copy without a receipt number
      await fileOneReceipt(d);
      item.kept = true;
    }
  } catch (err) {
    setReceiptStatus(`Could not save every receipt on its own (${err.message}). Press "Choose Receipts folder" and choose it again.`, true);
    return;
  }
  receiptFolderNote = "";   // no "saved in the folder" note after All: the status just says "Copied 2" (owner request 30 Dec)
  setReceiptStatus(receiptStatusText, receiptStatusIsError);
}
