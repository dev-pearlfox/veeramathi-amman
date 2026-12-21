// Admin tab, "Address Directory" card: Open shows a full-screen A4 preview with ONE TABLE PER MEMBER (owner's design, 30 Dec): row 1 the Roll No. and the
// name; then one row per address detail, the Home Address on the left and the Postal Address on the right (the owner tried them swapped, then put them back, 30 Dec); the last row the two mobile numbers
// ("1st - ..." and "2nd - ..."). Print / Save as PDF makes the PDF through the browser's print dialog (the same way as the Invitation). Nothing is written anywhere.
// The people are read when Open is pressed: the Dashboard's own people list leaves the address columns out on purpose to stay small (data.js), and this way
// the directory is always the latest. people.address is the Home Address, people.postal_address the Postal one (both typed on the Members page).
// Needs core.js ($, setStatus, escapeHtml), data.js (fetchAll) and member-order.js (isThalaikattu).

const AD_COLUMNS = "id,name,name_en,member_group,roll_number,donor_no,address,postal_address,mobile,mobile2";
const AD_SAME = "Same";   // the Postal column when the person has only a Home Address
const AD_MISSING_ROLL = "????";   // a Roll No. is short, and its column is narrow on a phone
const AD_MISSING = "?????????????";   // shown, in red, wherever a value is missing: empty address cell, mobile, Roll No., name (owner's text)
// The order of the address form on the Members page (member-address.js ADDRESS_FIELDS), so the card reads like the website.
const AD_ROWS = [["door", "Door No."], ["street", "Street"], ["area", "Area"], ["town", "Town"], ["city", "City"], ["district", "District"], ["country", "Country"], ["state", "State"], ["pincode", "Pincode"]];
const AD_NO_NUMBER = 1e9;          // a person with no number yet goes to the end of their list

const adPart = (address, key) => String(address?.[key] ?? "").trim();
const AD_OPTIONAL = ["town"];   // optional on the Members form too (member-address.js OPTIONAL_ADDRESS_FIELDS): left blank, not red, when empty
const adHasPart = (address) => AD_ROWS.some(([key]) => adPart(address, key));   // is any detail of this one address filled in?
const adHasAddress = (person) => adHasPart(person.address) || adHasPart(person.postal_address);
// Home Address only, no Postal Address at all: every Postal row says "Same" (owner request, 30 Dec). Not red: nothing is missing.
const adPostalCell = (person, key) => (!adHasPart(person.postal_address) && adPart(person.address, key) ? AD_SAME : adCell(adPart(person.postal_address, key), key));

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
  const rows = !adHasAddress(person) ? "" : AD_ROWS.map(([key, label]) => `
      <tr><th class="ad-label" scope="row">${label}</th><td>${adCell(adPart(person.address, key), key)}</td><td>${adPostalCell(person, key)}</td></tr>`).join("");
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

const adToday = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const adIsOpen = () => $("ad-overlay").classList.contains("open");

async function openAddressDirectory() {
  const openButton = $("ad-open");
  openButton.disabled = true;
  setStatus("ad-status", "Loading the addresses...", false);
  const { data, error } = await fetchAll("people", (query) => query.order("id"), AD_COLUMNS);
  openButton.disabled = false;
  if (error) { setStatus("ad-status", `Could not load the addresses: ${error.message}`, true); return; }
  const people = data.slice().sort(adCompare);
  const without = people.filter((person) => !adHasAddress(person)).length;
  $("ad-members").innerHTML = people.map(adCardHtml).join("");
  $("ad-summary").textContent = `${people.length} people${without ? `, ${without} without an address yet` : ""}`;
  $("ad-date").textContent = adToday();
  setStatus("ad-status", "", false);
  $("ad-overlay").classList.add("open");
  document.body.classList.add("ad-open");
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
  document.title = `Address Directory ${new Date().toISOString().slice(0, 10)}`;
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
$("ad-print").addEventListener("click", printAddressDirectory);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && adIsOpen()) closeAddressDirectory(); });
