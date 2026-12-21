// The "mobile number missing" list, as a printable A4 sheet (missing-phones.html).
// Thalaikattu members and donors with NO mobile number: Roll No., name and home city, and an empty box to write the number in.
// It only READS the members (the same sign-in as the other pages, kept by the browser). Nothing is saved from here.
// People marked Avoid are left out (no longer active). The same rule as supabase/list-missing-phones.sql.
const client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);

const PAGE_SIZE = 1000;   // Supabase sends at most 1000 rows at once
const DONOR_PREFIX = "D";
const SECTIONS = [
  { group: "thalaikattu", title: "தலைக்கட்டு", noun: "members" },
  { group: "others", title: "Donors", noun: "donors" },
];

const clean = (v) => (typeof v === "string" ? v.trim() : "");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// The home city: the Home Address city, then its town, then the Postal Address city, then the old "place" (ஊர்).
const homeCity = (p) => clean(p.address?.city) || clean(p.address?.town) || clean(p.postal_address?.city) || clean(p.place);
const rollText = (p) => (p.roll_number ?? (p.donor_no ? DONOR_PREFIX + p.donor_no : ""));
const rollSortKey = (p) => p.roll_number ?? p.donor_no ?? Infinity;   // a person with no number goes last

async function loadPeople() {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client.from("people")
      .select("id, name, name_en, place, address, postal_address, mobile, mobile2, roll_number, donor_no, member_group")
      .eq("avoid", false).order("id").range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
}

const byRoll = (a, b) => rollSortKey(a) - rollSortKey(b);
const byCity = (a, b) => {
  const ca = homeCity(a), cb = homeCity(b);
  if (!ca !== !cb) return ca ? -1 : 1;   // people with no city at the end
  return ca.localeCompare(cb, "ta") || byRoll(a, b);
};

const todayText = () => new Date().toLocaleDateString("en-GB").replace(/\//g, "-");

function rowHtml(p, n) {
  const tamil = clean(p.name), english = clean(p.name_en);
  const second = clean(p.mobile2);
  return `<tr>
    <td class="mp-n">${n}</td>
    <td class="mp-roll">${esc(rollText(p))}</td>
    <td class="mp-name"><b>${esc(tamil || english)}</b>${tamil && english ? `<small>${esc(english)}</small>` : ""}</td>
    <td class="mp-city">${esc(homeCity(p))}</td>
    <td class="mp-write">${second ? `<small>2nd no.: ${esc(second)}</small>` : ""}</td>
  </tr>`;
}

function sectionHtml(section, people, sortFn) {
  if (!people.length) return "";
  const rows = [...people].sort(sortFn).map((p, i) => rowHtml(p, i + 1)).join("");
  return `<section class="mp-section">
    <h2>${section.title} <span>${people.length} ${section.noun}</span></h2>
    <table class="mp-table">
      <thead><tr><th>No.</th><th>Roll No.</th><th>பெயர் / Name</th><th>Home city</th><th>Mobile number</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </section>`;
}

let missing = [];
let sortKey = "roll";

function render() {
  const sortFn = sortKey === "city" ? byCity : byRoll;
  const body = SECTIONS.map((s) => sectionHtml(s, missing.filter((p) => p.member_group === s.group), sortFn)).join("");
  $("mp-sheet").innerHTML = `
    <header class="mp-head">
      <h1>ஸ்ரீ வீரமாத்தி அம்மன் துணை</h1>
      <p>Mobile number missing list, ${missing.length} people. Please collect the number and write it in the last column. ${todayText()}</p>
      <p class="mp-pf">${pearlfoxMarkHtml()}</p>
    </header>
    ${body || `<p class="mp-none">Nobody is missing a mobile number.</p>`}`;
  document.querySelectorAll(".mp-sort").forEach((b) => {
    const on = b.dataset.sort === sortKey;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

async function start() {
  const { data: { session } } = await client.auth.getSession();
  if (!session) {
    $("mp-status").innerHTML = `Not signed in. Sign in on the <a href="members.html">Members page</a> first, then reload this page.`;
    return;
  }
  try {
    const people = await loadPeople();
    missing = people.filter((p) => !clean(p.mobile));
  } catch (e) {
    $("mp-status").textContent = `Could not load the members: ${e.message || e}`;
    return;
  }
  $("mp-status").textContent = `${missing.length} people have no mobile number.`;
  $("mp-sheet").hidden = false;
  $("mp-print").disabled = false;
  render();
}

document.querySelectorAll(".mp-sort").forEach((b) => b.addEventListener("click", () => { sortKey = b.dataset.sort; render(); }));
$("mp-print").addEventListener("click", () => window.print());
start();
