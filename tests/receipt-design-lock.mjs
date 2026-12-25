// Receipt DESIGN LOCK (function-expenses/RECEIPT_RULES.md, rule 00): the receipt picture must stay exactly as the owner approved it.
// It draws the three sample receipts, fingerprints every pixel (SHA-256) and compares with tests/receipt-design.lock.json.
//   node tests/receipt-design-lock.mjs            check: fails if even one pixel of any sample changed
//   node tests/receipt-design-lock.mjs --accept   save the new look, ONLY after the owner asked for the design change and approved the picture
// Same run rules as receipt-sizes.mjs (server on port 8099, this Mac's Chromium and fonts; the fingerprint belongs to this Mac).
import fs from "fs";
import { browser, page, cases } from "./receipt-samples.mjs";

const LOCK = new URL("./receipt-design.lock.json", import.meta.url);
const drawAll = () => page.evaluate(async (cases) => {
  const out = [];
  for (const d of cases) {
    const blob = await renderReceiptBlob(d);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const bmp = await createImageBitmap(blob);
    out.push({ w: bmp.width, h: bmp.height, png: btoa(bin) });
  }
  return out;
}, cases);

// Hash the decoded pixels, not the PNG file, so a different PNG compressor cannot cause a false alarm.
const pixelHash = (png) => page.evaluate(async (b64) => {
  const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: "image/png" }));
  const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext("2d"); x.drawImage(bmp, 0, 0);
  const px = x.getImageData(0, 0, bmp.width, bmp.height).data;
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", px));
  return [...sum].map((v) => v.toString(16).padStart(2, "0")).join("");
}, png);

const names = ["normal", "hard (long name, long address, crore)", "no receipt number"];
const now = [];
for (const r of await drawAll()) now.push({ size: `${r.w}x${r.h}`, hash: await pixelHash(r.png) });
const again = [];
for (const r of await drawAll()) again.push(await pixelHash(r.png));
let ok = now.every((n, i) => n.hash === again[i]);
console.log((ok ? "PASS" : "FAIL") + " drawing the same receipt twice gives the same picture (the lock can be trusted)");

if (process.argv.includes("--accept")) {
  fs.writeFileSync(LOCK, JSON.stringify(now, null, 2) + "\n");
  console.log("SAVED the new design lock: " + now.map((n) => n.size).join(", "));
  await browser.close(); process.exit(ok ? 0 : 1);
}
const saved = JSON.parse(fs.readFileSync(LOCK, "utf8"));
now.forEach((n, i) => {
  const same = saved[i] && saved[i].hash === n.hash;
  ok = ok && same;
  console.log((same ? "PASS" : "FAIL") + " design is exactly as approved: " + names[i] + " " + n.size + (same ? "" : "  (was " + (saved[i] ? saved[i].size : "missing") + ")"));
});
if (!ok) console.log("The receipt looks different from the approved design. Undo the change, or (only if the owner asked for it) run with --accept.");
await browser.close();
process.exit(ok ? 0 : 1);
