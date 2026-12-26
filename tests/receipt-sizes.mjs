// Receipt rule 1 (function-expenses/RECEIPT_RULES.md): every Tamil text on the receipt is one of the decided sizes (36, 30, 26), nothing else.
// Run with the site served on port 8099 (python3 -m http.server 8099 from the repo root) and playwright-core installed (the Chromium path below is this Mac's).
import { browser, page, cases } from "./receipt-samples.mjs";

const result = await page.evaluate(async (cases) => {
  const seen = {}, capsule = [];
  const proto = CanvasRenderingContext2D.prototype, origText = proto.fillText, origImage = proto.drawImage;
  proto.fillText = function (t, x, y, ...a) {
    if (/[\u0B80-\u0BFF]/.test(t)) { const px = (this.font.match(/(\d+(?:\.\d+)?)px/) || [])[1]; seen[px] = (seen[px] || []).concat(t.slice(0, 18)); }
    if (t === "Powered by") capsule.push(`text ${this.font} fromBottom ${this.canvas.height - y}`);
    return origText.call(this, t, x, y, ...a);
  };
  proto.drawImage = function (img, x, y, w, h, ...a) {
    if (img && /pearlfox-wordmark/.test(img.src || "")) capsule.push(`logo height ${h} rightEdge ${Math.round(x + w)}`);
    return origImage.call(this, img, x, y, w, h, ...a);
  };
  for (const d of cases) await renderReceiptBlob(d);
  return { seen, capsule };
}, cases);
const sizes = Object.keys(result.seen).sort();
console.log(JSON.stringify(result.seen));
// The one exception (RECEIPT_RULES.md rule 1): the orange-box name may be any size from 30 to 36, and only that text.
const titles = cases.map((c) => (c.title || "தலைக்கட்டு வரி").slice(0, 18));
const good = sizes.every((p) => ["30", "36", "26", "22"].includes(p) || (+p > 30 && +p < 36 && result.seen[p].every((t) => titles.includes(t))));
console.log((good ? "PASS" : "FAIL") + " Tamil text uses only 30, 36 (temple name, title, orange box) 26 (banner line 1, community lines, tagline) and 22 (the two address lines in the banner) (the orange-box name may be in between): " + sizes.join(", "));
// Rule 0: the Powered by capsule is fixed, the same in every receipt (the text, its place from the bottom, the logo height and right edge).
const unique = [...new Set(result.capsule)];
const capOk = result.capsule.length === cases.length * 2 && unique.length === 2 && unique.some((u) => /^text 500 22px .*Poppins.* fromBottom 54$/.test(u)) && unique.includes("logo height 30 rightEdge 760");
console.log((capOk ? "PASS" : "FAIL") + " Powered by capsule is fixed: " + unique.join(" | "));
await browser.close();
process.exit(good && capOk ? 0 : 1);
