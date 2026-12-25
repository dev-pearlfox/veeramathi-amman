// The fonts the receipt picture is drawn with, kept INSIDE the project (function-expenses/receipt-fonts/), not fetched from Google.
// Why (owner request 25 Dec: "fix the font size"): the same receipt must look the same on every phone and printer. Google Fonts can be slow, blocked or offline, and the
// canvas then silently draws in a fallback font with different letter widths, so the sizes decided in RECEIPT_RULES.md no longer fit. These private family names
// ("Receipt Tamil", "Receipt Poppins") are used by receipt-image.js only; the pages keep their own Google fonts. Files: Noto Sans Tamil and Poppins, weight 500, from Google Fonts
// (SIL Open Font License 1.1, free to host). Each row: [family, file, unicode-range]; the ranges are Google's own, so each character comes from the same piece as before
// (the rupee sign is in the Tamil piece of Noto Sans Tamil and the Devanagari piece of Poppins).
// If a file is ever replaced, give it a NEW name (the browser keeps old files); the receipt-image.js ?v= number must change too.
const RECEIPT_FONTS_BASE = new URL("receipt-fonts/", document.currentScript.src).href;   // found next to THIS file (document.currentScript is empty later on)
const RECEIPT_FONT_FACES = [
  ["Receipt Tamil", "noto-tamil-tamil-500.woff2", "U+0964-0965, U+0B82-0BFA, U+200C-200D, U+20B9, U+25CC"],
  ["Receipt Tamil", "noto-tamil-latin-ext-500.woff2", "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"],
  ["Receipt Tamil", "noto-tamil-latin-500.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"],
  ["Receipt Poppins", "poppins-devanagari-500.woff2", "U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A"],
  ["Receipt Poppins", "poppins-latin-ext-500.woff2", "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"],
  ["Receipt Poppins", "poppins-latin-500.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"],
];

let receiptFontsPromise = null;
// Loads every piece (all six, 83 KB, once) and adds it to the page's fonts; resolves when the canvas can draw with them. Fails loudly: a receipt in the wrong font must not be sent.
function registerReceiptFonts() {
  receiptFontsPromise ??= Promise.all(RECEIPT_FONT_FACES.map(async ([family, file, unicodeRange]) => {
    const face = new FontFace(family, `url(${RECEIPT_FONTS_BASE + file})`, { weight: "500", unicodeRange, display: "block" });
    document.fonts.add(await face.load());
  })).catch(() => { receiptFontsPromise = null; throw new Error("Could not load the receipt fonts."); });
  return receiptFontsPromise;
}
