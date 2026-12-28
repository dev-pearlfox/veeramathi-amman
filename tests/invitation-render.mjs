// Shared by the invitation tests: draws page 10 (the gifts page) of the REAL booklet code (invitation-text.js + invitation-pages.js) with the REAL print styles
// (invitation.css, invitation-festive.css) in "Rich Festive" mode, on made-up OR the printed-booklet text, the way the WhatsApp PDF prints it (print media, 9 x 12 in).
// Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium. The Tamil fonts are the project's own files (functions-dashboard/fonts).
import { chromium } from "playwright-core";
export const launch = () => chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });

const FACES = [500, 600, 700, 800].map((w) => `@font-face { font-family: "Noto Sans Tamil"; font-weight: ${w}; src: url(fonts/NotoSansTamil-${w}.ttf); }`).join("\n");
const FIXTURE = (mode) => `<!doctype html><meta charset=utf-8>
<link rel=stylesheet href="style.css"><link rel=stylesheet href="invitation.css"><link rel=stylesheet href="invitation-share.css"><link rel=stylesheet href="invitation-festive.css"> <link rel=stylesheet href="invitation-gifts.css"><style>${FACES}
@media screen { #inv-share { display: block !important; } #inv-share .inv-page { display: block; position: relative; overflow: hidden; width: 9in; height: 12in; margin: 0; } }</style>
<body class="${mode}"><div id="inv-share"></div>
<script src="core.js"></script><script src="invitation-text.js"></script><script src="invitation-pages.js"></script>`;

// opts: { year, trend, scale } -> { page, errors, requests (every URL the page asked for) }; the page is page 10 for that year inside #inv-share.
export async function openGiftsPage(browser, { year = 2026, trend = true, scale = 1 } = {}) {
  const page = await browser.newPage({ viewport: { width: 864, height: 1152 }, deviceScaleFactor: scale });
  const errors = [], requests = []; page.on("request", (r) => requests.push(r.url())); page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.route("**/functions-dashboard/_p10.html", (r) => r.fulfill({ contentType: "text/html", body: FIXTURE(trend ? "inv-printing inv-sharing inv-festive inv-trend" : "inv-printing inv-sharing") }));
  await page.goto("http://localhost:8099/functions-dashboard/_p10.html", { waitUntil: "load" });
  await page.evaluate((year) => { document.getElementById("inv-share").innerHTML = invGiftsPage(10, { year, name: "திருவிழா" }); }, year);
  await page.emulateMedia({ media: trend ? "print" : "screen" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return { page, errors, requests };
}
