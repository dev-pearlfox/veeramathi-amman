// The Content-Security-Policy of every page must let the receipt draw (no browser needed).
// Owner report 6 Jan: the receipt preview stayed empty ("Could not load the receipt fonts") because font-src listed only Google and data:, so the
// browser blocked the receipt's OWN font files (function-expenses/receipt-fonts/*.woff2). The picture is drawn on a canvas and shown from a blob: address.
//   font-src must contain 'self' (own fonts)   img-src must contain blob: and data: (the preview)   no page may be left without a policy.
import fs from "fs";
const ROOT = new URL("..", import.meta.url).pathname;
const pages = ["index.html", "function-expenses/index.html", "function-expenses/members.html", "function-expenses/missing-phones.html", "functions-dashboard/index.html", "noticeboard/index.html", "noticeboard/gallery.html"];
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const directive = (policy, name) => (policy.split(";").map((d) => d.trim()).find((d) => d.startsWith(name + " ")) ?? "").split(/\s+/).slice(1);
for (const page of pages) {
  const policy = fs.readFileSync(ROOT + page, "utf8").match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/)?.[1];
  if (!policy) { ok(false, `${page}: has a Content-Security-Policy`); continue; }
  ok(directive(policy, "font-src").includes("'self'"), `${page}: font-src allows the site's own fonts ('self')`);
  ok(["blob:", "data:"].every((s) => directive(policy, "img-src").includes(s)), `${page}: img-src allows blob: and data: (the receipt preview)`);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
