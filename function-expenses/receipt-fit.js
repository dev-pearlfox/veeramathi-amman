// On a phone the receipt picture is made as tall as the room left in the box allows, so the number box and the buttons are seen without scrolling
// (owner request 29 Dec). The room is MEASURED, not guessed: everything in the card that is not the picture (heading, number box, the red lines, the
// folder row, the buttons) is taken from the screen height, so a person with no warnings gets a bigger picture than one with two of them.
// Never under RF_MIN_PX (below that the writing on the receipt cannot be read: the box scrolls instead) and never over what it was before (46% of the screen, 420px).
// Wide screens keep the plain CSS value (receipt.css). receipt.js calls watch() once when it builds the box and fit() each time a receipt is shown;
// the box works without this file. Needs receipt.js's box (receiptBox).

const RF_MIN_PX = 200;
const RF_MAX_PX = 470;   // was 420: the owner asked for a bigger picture (30 Dec); receipt-phone.css trims the space around it
const RF_MAX_SCREEN_SHARE = 0.54;   // was 0.46
const RF_PHONE = window.matchMedia("(max-width: 600px)");
let rfFrame = 0;

function fitReceiptPicture() {
  if (!receiptBox || receiptBox.classList.contains("hidden")) return;
  if (!RF_PHONE.matches) { receiptBox.style.removeProperty("--receipt-img-h"); return; }
  const card = receiptBox.querySelector(".receipt-card"), picture = receiptEl("receipt-img");
  const boxStyle = getComputedStyle(receiptBox);
  const cardRoom = receiptBox.clientHeight - parseFloat(boxStyle.paddingTop) - parseFloat(boxStyle.paddingBottom) - (card.offsetHeight - card.clientHeight);
  const others = card.scrollHeight - picture.getBoundingClientRect().height;   // the whole card except the picture
  const cap = Math.min(RF_MAX_SCREEN_SHARE * window.innerHeight, RF_MAX_PX);
  const height = Math.round(Math.max(RF_MIN_PX, Math.min(cardRoom - others, cap)));
  const value = `${height}px`;
  if (receiptBox.style.getPropertyValue("--receipt-img-h") !== value) receiptBox.style.setProperty("--receipt-img-h", value);
}

// The red lines and the folder row appear a moment after the box opens (the duplicate check, the folder lookup): one fit per frame, however many changes.
function fitReceiptPictureSoon() {
  cancelAnimationFrame(rfFrame);
  rfFrame = requestAnimationFrame(fitReceiptPicture);
}

function watchReceiptFit(box) {
  new MutationObserver(fitReceiptPictureSoon).observe(box.querySelector(".receipt-card"), { childList: true, characterData: true, subtree: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", fitReceiptPictureSoon);
}

window.receiptFit = { watch: watchReceiptFit, fit: fitReceiptPicture };
