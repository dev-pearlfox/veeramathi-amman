// Shared by the receipt tests: opens a page that can draw receipts (port 8099, this Mac's Chromium) and the three sample receipts.
// Samples: a normal one, the hard one (long name, long address, crore amount, two-line box title) and one with no receipt number.
import { chromium } from "playwright-core";
export const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
export const page = await browser.newPage();
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());   // NO Google: the receipt must use only its own fonts (function-expenses/receipt-fonts.js), as on a phone with a bad network
await page.route("**/function-expenses/static-test.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8><script src="../money-format.js" defer></script><script src="amount-words.js?v=20261228a" defer></script><script src="receipt-image.js" defer></script><body>x` }));
await page.goto("http://localhost:8099/function-expenses/static-test.html", { waitUntil: "load" });

export const cases = [
  { name: "சோதனை நபர்", place: "Test Street 3, Testcity", amount: 1200, receipt: "1004", festival: "Thai Thiruvizha - 2027", date: "03/01/2027", title: "" },
  { name: "Test Person Longname Fourthson and Test Person Longname Fifthson", place: "Test Apartments Block 12 Flat 304, Test Long Street Name Extension, Testcity Testdistrict", amount: 12345678, receipt: "1004", festival: "Thai Thiruvizha - 2027", date: "03/01/2027", title: "திருப்பணி நன்கொடை தனிப்பட்ட பெயர்" },
  { name: "Test Person", place: "Test Street 3", amount: 500, receipt: "", festival: "Pournami & Paramaripu 2027", date: "03/01/2027", title: "" },
];
