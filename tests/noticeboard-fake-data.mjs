// A made-up noticeboard for tests: what the database function noticeboard_board answers (noticeboard/noticeboard-setup.sql), with invented people only.
// Used by opening noticeboard/index.html with the Supabase script stubbed (noticeboardPage below), so the REAL board-view.js / board.css draw it.
// Needs the local server on port 8099 and this Mac's Chromium, like the other tests.
import { chromium } from "playwright-core";

const NAMES = ["திரு. அ.குமார் செட்டியார் – லதா", "திரு. ப.சுந்தர் செட்டியார் – மீனாட்சி", "திரு. க.ரவி செட்டியார் – கார்த்தியாயினி", "திரு. ம.வேலன் செட்டியார் – மங்கையர்கரசி",
  "திரு. ச.கணேஷ் செட்டியார் – அமுதா", "திரு. ர.மணி செட்டியார் – ஈஸ்வரி", "திரு. வி.சரவணன் செட்டியார் – அலங்காரவள்ளி", "திரு. த.பாலு செட்டியார் – தர்ஷினி"];

export function fakeBoard() {
  const people = [], ledger = [], income = [];
  const fn = { id: "f1", name: "ஆடி திருவிழா", year: 2026, santha_amount: 201, hidden_income_kinds: [] };
  let roll = 1001;
  [4, 3, 2].forEach((count, t) => {
    for (let no = 1; no <= count; no++, roll++) {
      const id = `p${roll}`, name = NAMES[(roll - 1001) % NAMES.length];
      people.push({ id, name, name_en: `Person ${roll}`, roll_number: String(roll), donor_no: null, member_group: "thalaikattu", family_group: t + 1, member_no: no, created_at: "2025-01-01T00:00:00+05:30", avoid: false });
      ledger.push({ function_id: "f1", person_id: id, santha: roll % 3 ? 201 : 0, santha_checked: roll % 3 !== 0, absent: roll === 1006 });
      if (roll % 2) income.push({ function_id: "f1", kind: "thirupani", roll_no: String(roll), amount: roll === 1001 ? 5000 : 2001 });
    }
  });
  [1, 2].forEach((no) => {
    people.push({ id: `d${no}`, name: `நன்கொடையாளர் ${no}`, name_en: `Donor ${no}`, roll_number: null, donor_no: no, member_group: "others", family_group: null, member_no: no, created_at: "2025-01-01T00:00:00+05:30", avoid: false });
    ledger.push({ function_id: "f1", person_id: `d${no}`, santha: 0, santha_checked: false, absent: false });
    income.push({ function_id: "f1", kind: "donation", roll_no: `D${no}`, amount: 1000 * no });
  });
  return { ok: true, mine: ["p1001"], functions: [fn], people, ledger, income, funds: [] };
}

// Opens the real noticeboard page signed in as the first person. Returns the page.
export async function noticeboardPage(browser, width, height = 800, lang = null) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());   // the real library is not needed: a stand-in answers
  await page.addInitScript((data) => {
    window.supabase = { createClient: () => ({ rpc: async () => ({ data, error: null }) }) };
    localStorage.setItem("nb-phone", "9876543210");
    if (data.__lang) localStorage.setItem("nb-lang", data.__lang);
  }, { ...fakeBoard(), __lang: lang });
  await page.goto("http://localhost:8099/noticeboard/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#nb-tbody tr", { timeout: 8000 });
  await page.waitForTimeout(300);
  return page;
}
export const launchChromium = () => chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
