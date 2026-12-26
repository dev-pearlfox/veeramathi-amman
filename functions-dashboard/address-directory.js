// Admin tab, "Address Directory" card: Open shows a full-screen A4 preview with ONE TABLE PER MEMBER (owner's design, 30 Dec): row 1 the Roll No. and the
// name; then one row per address detail, the Home Address on the left and the Postal Address on the right (the owner tried them swapped, then put them back, 30 Dec); the last row the two mobile numbers
// ("1st - ..." and "2nd - ..."). Print / Save as PDF makes the PDF through the browser's print dialog (the same way as the Invitation). Nothing is written anywhere.
// The people are read when Open is pressed: the Dashboard's own people list leaves the address columns out on purpose to stay small (data.js), and this way
// the directory is always the latest. people.address is the Home Address, people.postal_address the Postal one (both typed on the Members page).
// Two views of the same people (owner request, 22 Dec 2026): the cards above, and the Post Address view = the compact two-column list of the final address PDF
// (number, name, ONE address text, Cell), for posting. Two buttons before Print switch between them (Directory view / Post Address view); Print / Save as PDF prints the one on screen.
// Both views are drawn on real A4 sheets, one under another, and printed as the same sheets (address-pages.js).
// Two more views are paper FORMS (address-forms.js): Correction form view (one sheet per member, to check and correct) and, from its own button, the blank New member form.
// Needs core.js ($, setStatus, escapeHtml), data.js (fetchAll), member-order.js (isThalaikattu) and address-pages.js.

const AD_COLUMNS = "id,name,name_en,member_group,roll_number,donor_no,address,postal_address,mobile,mobile2";
const AD_SAME = "Same as Home Address";   // ONE merged Postal box (bold, in the middle) when the Postal Address is the same as the Home Address
const AD_MISSING_ROLL = "????";   // a Roll No. is short, and its column is narrow on a phone
const AD_MISSING = "?????????????";   // shown, in red, wherever a value is missing: empty address cell, mobile, Roll No., name (owner's text)
// The order of the address form on the Members page (member-address.js ADDRESS_FIELDS), so the card reads like the website.
// The third item is the Tamil label (the Members page wording), used only by the paper forms (address-forms.js).
const AD_ROWS = [["door", "Door No.", "கதவு எண்"], ["street", "Street", "தெரு"], ["area", "Area", "பகுதி"], ["town", "Town", "ஊர்"], ["city", "City", "நகரம்"], ["district", "District", "மாவட்டம்"], ["country", "Country", "நாடு"], ["state", "State", "மாநிலம்"], ["pincode", "Pincode", "பின்கோடு"]];
const AD_NO_NUMBER = 1e9;          // a person with no number yet goes to the end of their list

const adPart = (address, key) => String(address?.[key] ?? "").trim();
const AD_OPTIONAL = ["town"];   // optional on the Members form too (member-address.js OPTIONAL_ADDRESS_FIELDS): left blank, not red, when empty
const adHasPart = (address) => AD_ROWS.some(([key]) => adPart(address, key));   // is any detail of this one address filled in?
const adHasAddress = (person) => adHasPart(person.address) || adHasPart(person.postal_address);
// Same = there is a Home Address AND the Postal Address is empty or has exactly the same nine details (spaces and capitals ignored). Then the nine Postal
// rows become ONE box, no lines inside, "Same as Home Address" in bold in the middle (owner request, 22 Dec). Not red: nothing is missing.
const adNorm = (value) => String(value ?? "").trim().toLowerCase();
const adSameAsHome = (person) => adHasPart(person.address)
  && (!adHasPart(person.postal_address) || AD_ROWS.every(([key]) => adNorm(adPart(person.address, key)) === adNorm(adPart(person.postal_address, key))));
// The Postal cell of one row: the merged box sits in the first row and spans all nine; the other rows add no cell.
const adPostalCell = (person, key, index) => {
  if (!adSameAsHome(person)) return `<td>${adCell(adPart(person.postal_address, key), key)}</td>`;
  return index === 0 ? `<td class="ad-same" rowspan="${AD_ROWS.length}">${AD_SAME}</td>` : "";
};

// Stored as plain 10 digits (India) or "+971501234567" (another country). India reads as 98765 43210, as on the Members page.
function adMobileText(value) {
  const raw = String(value ?? "").replace(/\s+/g, "");
  return /^\d{10}$/.test(raw) ? `${raw.slice(0, 5)} ${raw.slice(5)}` : raw;
}

// தலைக்கட்டு show the Roll No. (1001 ...), a donor shows D1, D2 ... (people.donor_no).
function adRollLabel(person) {
  if (isThalaikattu(person)) return person.roll_number ?? "";
  return person.donor_no != null ? `D${person.donor_no}` : "";
}

const adNumberOf = (person) => (isThalaikattu(person) ? person.roll_number : person.donor_no) ?? AD_NO_NUMBER;

// தலைக்கட்டு first, by Roll No.; then donors, by their number; the name breaks any tie.
const adCompare = (a, b) => Number(isThalaikattu(b)) - Number(isThalaikattu(a))
  || adNumberOf(a) - adNumberOf(b)
  || (a.name || a.name_en || "").localeCompare(b.name || b.name_en || "");

// Anything missing is drawn by adMissing: red (address-directory.css .ad-none), so it cannot be overlooked (owner request, 30 Dec).
const adMissing = (text = AD_MISSING) => `<span class="ad-none">${text}</span>`;
const adCell = (value, key) => (value ? escapeHtml(value) : AD_OPTIONAL.includes(key) ? "" : adMissing());
// "1st - 98765 43210" / "2nd - ...". A missing 1st number is red; the 2nd is optional, so without it the cell stays empty (owner request, 30 Dec).
const adPhone = (label, number, optional = false) => {
  const text = adMobileText(number);
  if (!text && optional) return "";
  return `${label} - ${text ? escapeHtml(text) : adMissing()}`;
};

function adCardHtml(person) {
  const english = person.name && person.name_en ? `<small>${escapeHtml(person.name_en)}</small>` : "";
  // Every card lists ALL nine lines, so a missing one shows red instead of the row vanishing (owner request, 30 Dec).
  const rows = !adHasAddress(person) ? "" : AD_ROWS.map(([key, label], index) => `
      <tr><th class="ad-label" scope="row">${label}</th><td>${adCell(adPart(person.address, key), key)}</td>${adPostalCell(person, key, index)}</tr>`).join("");
  return `<table class="ad-card">
      <tr class="ad-top">
        <td class="ad-label"><span class="ad-cap">Roll No.</span><span class="ad-roll">${adRollLabel(person) === "" ? adMissing(AD_MISSING_ROLL) : escapeHtml(String(adRollLabel(person)))}</span></td>
        <td colspan="2"><span class="ad-cap">Name</span><span class="ad-name">${person.name || person.name_en ? escapeHtml(person.name || person.name_en) : adMissing()}${english}</span></td>
      </tr>
      <tr class="ad-heads"><th class="ad-label"></th><th scope="col">Home Address</th><th scope="col">Postal Address</th></tr>${rows}
      ${adHasAddress(person) ? "" : `<tr><td colspan="3">${adMissing()}</td></tr>`}
      <tr class="ad-phones"><th class="ad-label" scope="row">Mobile</th><td>${adPhone("1st", person.mobile)}</td><td>${adPhone("2nd", person.mobile2, true)}</td></tr>
    </table>`;
}

// ---- Post Address view: Roll No. / D-number, the Tamil name first (English only when there is no Tamil one), the address as one text, the mobile numbers.
// The address is the Postal Address, or the Home Address when there is no Postal one. Missing details are simply left out; no address at all shows red.
function adPostAddress(person) {
  const address = adHasPart(person.postal_address) ? person.postal_address : person.address;
  const part = (key) => adPart(address, key);
  const parts = ["door", "street", "area", "town", "city", "district", "state", "country"].map(part).filter(Boolean);
  // A detail that repeats the one before it is printed once: Town Salem, City Salem, District Salem -> "Salem".
  const text = parts.filter((value, i) => i === 0 || adNorm(value) !== adNorm(parts[i - 1]))
    .filter((value) => adNorm(value) !== "india")   // a posting inside India needs no country
    .join(", ");
  if (!text) return adMissing();
  return escapeHtml(part("pincode") ? `${text} - ${part("pincode")}` : text);
}

// showNo false: the number is left out (owner option "Hide Roll No." in the Options menu of the bar), so the line starts with the name.
function adPostHtml(person, showNo = true) {
  const numbers = [person.mobile, person.mobile2].map(adMobileText).filter(Boolean).map(escapeHtml).join(", ");
  const label = adRollLabel(person);
  const number = showNo ? `<span class="ad-post-no">${label === "" ? adMissing(AD_MISSING_ROLL) : `${escapeHtml(String(label))}.`}</span> ` : "";
  return `<div class="ad-post">
      ${number}<span class="ad-post-name">${person.name || person.name_en ? escapeHtml(person.name || person.name_en) : adMissing()}</span>
      <p class="ad-post-address">${adPostAddress(person)}</p>
      <p class="ad-post-cell">Cell: ${numbers || adMissing()}</p>
    </div>`;
}

const adToday = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
// Four views: cards (Directory), post (Post Address), form (Correction forms), new (the blank New member form). #ad-overlay carries the one on screen in data-view,
// each has its own sheets in #ad-pages-<view> (the others are hidden) and its own button #ad-view-<view>, highlighted while it is on screen (address-directory.css).
// The two form views are drawn the first time they are shown (address-forms.js measures them, so they must be on screen), and again after every Open.
const AD_VIEWS = ["cards", "post", "form", "new"];
const AD_PRINT_NAMES = { cards: "Address Directory", post: "Post Address", form: "Member Correction Forms", new: "New Member Form" };   // the PDF's default file name
const adBuilt = { form: false, new: false };
function adSetView(view) {
  $("ad-overlay").dataset.view = view;
  AD_VIEWS.forEach((name) => {
    $(`ad-pages-${name}`).hidden = name !== view;
    $(`ad-view-${name}`).setAttribute("aria-pressed", String(name === view));
  });
  if (view === "form" && !adBuilt.form) { adBuildFormView(); adBuilt.form = true; }
  if (view === "new" && !adBuilt.new) { adBuildNewView(); adBuilt.new = true; }
  adFitPages();
  document.querySelector(".ad-scroll").scrollTop = 0;
}

const adIsOpen = () => $("ad-overlay").classList.contains("open");

let adPeople = [];    // the sorted people of the open preview; kept so the Post Address sheets can be packed again
let adShowNo = true;  // Post Address view: the Roll No. / D-number in front of each name (unless "Hide Roll No." is ticked in the Options menu)

// One view, packed onto A4 sheets: the first sheet carries the heading and the date. The Post Address sheets have none (title ""): the room is for entries.
function adBuildView(pagesId, title, htmls, grid) {
  const available = $(grid ? "ad-probe-post" : "ad-probe").offsetHeight;   // the text height of a sheet: 297 mm less the page margins (address-directory.css)
  const head = title ? `<div class="ad-head"><h1 class="ad-title">${title}</h1><p class="ad-sub">${adToday()}</p></div>` : "";
  const headHeight = title ? adMeasure("ad-m-head", [head], false)[0].height : 0;
  $(pagesId).innerHTML = adPagesHtml(adMeasure(grid ? "ad-m-post" : "ad-m-cards", htmls, grid), { available, headHeight, head, grid });
}
// Own function because the Roll No. changes how the lines wrap, so a toggle packs the Post Address sheets again.
const adBuildPostView = () => adBuildView("ad-pages-post", "", adPeople.map((person) => adPostHtml(person, adShowNo)), true);
function adBuildViews() {
  adBuildView("ad-pages-cards", "Address Directory", adPeople.map(adCardHtml), false);
  adBuildPostView();
}
// The Options menu (Post Address view only). Hide Roll No. changes how the lines wrap, so it packs the sheets again; Hide lines only makes the entry borders
// see-through (a class on the overlay, address-directory.css), so nothing moves and the sheets stay as they are. Both are ticked off whenever the preview opens.
function adSetOptionsOpen(open) {
  const menu = $("ad-options-menu");
  menu.hidden = !open;
  menu.classList.remove("ad-menu-right");
  if (open && menu.getBoundingClientRect().right > document.documentElement.clientWidth - 8) menu.classList.add("ad-menu-right");   // would run off the right edge: line it up with the button's right side instead
  $("ad-options-btn").setAttribute("aria-expanded", String(open));
  $("ad-options-btn").setAttribute("aria-pressed", String(open));   // white while the menu is open, like the view buttons
}
function adResetOptions() {
  $("ad-opt-hide-no").checked = false;
  $("ad-opt-hide-lines").checked = false;
  adShowNo = true;
  $("ad-overlay").classList.remove("ad-no-lines");
  adSetOptionsOpen(false);
}

async function openAddressDirectory() {
  const openButton = $("ad-open");
  openButton.disabled = true;
  setStatus("ad-status", "Loading the addresses...", false);
  const { data, error } = await fetchAll("people", (query) => query.order("id"), AD_COLUMNS);
  openButton.disabled = false;
  if (error) { setStatus("ad-status", `Could not load the addresses: ${error.message}`, true); return; }
  const people = data.slice().sort(adCompare);
  const without = people.filter((person) => !adHasAddress(person)).length;
  $("ad-summary").textContent = `${people.length} people${without ? `, ${without} without an address yet` : ""}`;
  setStatus("ad-status", "", false);
  $("ad-overlay").classList.add("open");   // open first: the page heights are measured in the visible overlay
  document.body.classList.add("ad-open");
  await document.fonts.ready;
  adPeople = people;
  adResetOptions();   // it always opens with the numbers and the lines shown
  adBuildViews();
  adBuilt.form = adBuilt.new = false;   // the forms are drawn again from these people when their view is first shown
  adSetView("cards");   // it always opens on the cards
  $("ad-close").focus();
}

function closeAddressDirectory() {
  $("ad-overlay").classList.remove("open");
  document.body.classList.remove("ad-open");
  $("ad-open").focus();
}

// The print shows only the overlay (address-directory.css). The tab title is the PDF's default file name.
async function printAddressDirectory() {
  const originalTitle = document.title;
  document.title = `${AD_PRINT_NAMES[$("ad-overlay").dataset.view]} ${new Date().toISOString().slice(0, 10)}`;
  document.body.classList.add("ad-printing");
  await document.fonts.ready;
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("ad-printing");
    document.title = originalTitle;
  }, { once: true });
  window.print();
}

$("ad-open").addEventListener("click", openAddressDirectory);
$("ad-close").addEventListener("click", closeAddressDirectory);
AD_VIEWS.forEach((name) => $(`ad-view-${name}`).addEventListener("click", () => adSetView(name)));
$("ad-options-btn").addEventListener("click", () => adSetOptionsOpen($("ad-options-menu").hidden));
$("ad-opt-hide-no").addEventListener("change", (e) => { adShowNo = !e.target.checked; adBuildPostView(); });
$("ad-opt-hide-lines").addEventListener("change", (e) => $("ad-overlay").classList.toggle("ad-no-lines", e.target.checked));
document.addEventListener("click", (e) => { if (!e.target.closest("#ad-options")) adSetOptionsOpen(false); });   // a click anywhere else closes the menu
$("ad-print").addEventListener("click", printAddressDirectory);
window.addEventListener("resize", () => { if (adIsOpen()) adFitPages(); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !adIsOpen()) return;
  if (!$("ad-options-menu").hidden) { adSetOptionsOpen(false); $("ad-options-btn").focus(); return; }   // Escape first closes the menu, then the preview
  closeAddressDirectory();
});
