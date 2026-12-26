// Admin > Address Directory, the two FORM views (owner request, 27 Dec 2026): paper forms to hand to members.
//  - "Correction form view": ONE A4 PAGE PER MEMBER, in Roll No. order. Three columns: the label (Tamil), the member's CURRENT details printed from the
//    database, and an empty box to write the CORRECT detail in. Roll No., Names, the two mobiles, the Home Address and the Postal Address (nine lines each),
//    then a signature and date box. Nothing missing is shown in red here (the member is going to fill it in): an empty detail is just an empty box.
//  - "New member form" (its own button): ONE blank A4 page, the same lines with no "current" column, to photocopy for a new member.
// Everything on the forms is Tamil only (owner, 26 Dec), except "Roll No." (the word the Noticeboard uses too). The address labels are the Members page wording (member-address.js ADDRESS_FIELDS); the Tamil of the rest is new and the owner should read it.
// The sheets are the same real A4 sheets as the other views (address-pages.js / address-directory.css), so the print is what is on screen.
// Needs core.js (escapeHtml) and address-directory.js (AD_ROWS, adPart, adSameAsHome, adRollLabel, adMobileText, adPeople).

const AD_F = {
  temple: "ஸ்ரீ வீரமாத்தி அம்மன் துணை",
  fixTitle: "உறுப்பினர் விவரத் திருத்தப் படிவம்",
  newTitle: "புதிய உறுப்பினர் படிவம்",
  fixNote: "மேலே உள்ள விவரங்களைச் சரிபார்த்து, தவறு இருந்தால் வலப்பக்கப் பெட்டியில் சரியான விவரத்தை எழுதி, இந்தப் படிவத்தைக் குழுவிடம் ஒப்படைக்கவும்.",
  newNote: "எல்லா விவரங்களையும் தெளிவாக எழுதி, இந்தப் படிவத்தைக் குழுவிடம் ஒப்படைக்கவும்.",
  current: "தற்போதைய விவரம்",
  write: "சரியான விவரம் (இங்கே எழுதவும்)",
  writeNew: "விவரம் (இங்கே எழுதவும்)",
  member: "உறுப்பினர்",
  home: "வீட்டு முகவரி",
  postal: "அஞ்சல் முகவரி",
  same: "வீட்டு முகவரியே",
  sameTick: "&#9744;&nbsp; வீட்டு முகவரியே",
  roll: "Roll No.",
  nameTa: "பெயர் (தமிழ்)",
  nameEn: "பெயர் (ஆங்கிலம்)",
  mobile1: "வாட்ஸ்அப் எண்",
  mobile2: "மற்றொரு மொபைல் எண்",
  signature: "உறுப்பினர் கையொப்பம்",
  date: "தேதி",
};

const adFormText = (value) => escapeHtml(String(value ?? ""));

// The table of one form. person = a member (correction form), null = the blank new member form (no "current" column).
function adFormTableHtml(person) {
  const withCurrent = Boolean(person), columns = withCurrent ? 3 : 2;
  const cur = (text, extra = "") => (withCurrent ? `<td class="ad-f-cur ${extra}">${adFormText(text)}</td>` : "");
  const row = (label, currentCell, writeClass = "") => `<tr><th scope="row" class="ad-f-label">${label}</th>${currentCell}<td class="ad-f-write ${writeClass}"></td></tr>`;
  const section = (label, extra = "") => `<tr class="ad-f-sec"><th colspan="${columns}">${label}${extra}</th></tr>`;
  const addressRows = (address) => AD_ROWS.map(([key, , tamil]) => row(tamil, cur(withCurrent ? adPart(address, key) : "")));

  const same = withCurrent && adSameAsHome(person);   // the Postal Address is the Home one: ONE box in the Current column, like the Directory view
  const postal = AD_ROWS.map(([key, , tamil], index) => row(tamil,
    !withCurrent ? "" : !same ? cur(adPart(person.postal_address, key)) : index === 0 ? `<td class="ad-f-cur ad-f-same" rowspan="${AD_ROWS.length}">${AD_F.same}</td>` : ""));

  return `<table class="ad-f-table">
    <colgroup><col class="ad-f-c-label">${withCurrent ? '<col class="ad-f-c-cur">' : ""}<col></colgroup>
    <thead><tr class="ad-f-colhead"><th></th>${withCurrent ? `<th>${AD_F.current}</th>` : ""}<th>${withCurrent ? AD_F.write : AD_F.writeNew}</th></tr></thead>
    <tbody>
      ${section(AD_F.member)}
      ${row(AD_F.roll, cur(withCurrent ? adRollLabel(person) : ""), "ad-f-na")}
      ${row(AD_F.nameTa, cur(withCurrent ? person.name : ""))}
      ${row(AD_F.nameEn, cur(withCurrent ? person.name_en : ""))}
      ${row(AD_F.mobile1, cur(withCurrent ? adMobileText(person.mobile) : ""))}
      ${row(AD_F.mobile2, cur(withCurrent ? adMobileText(person.mobile2) : ""))}
      ${section(AD_F.home)}
      ${addressRows(withCurrent ? person.address : null).join("")}
      ${section(AD_F.postal, withCurrent ? "" : `<span class="ad-f-tick">${AD_F.sameTick}</span>`)}
      ${postal.join("")}
    </tbody></table>`;
}

const adFormPageHtml = (person) => `<section class="ad-page ad-form-page"><div class="ad-form-body">
    <div class="ad-f-head"><div class="ad-f-temple">${AD_F.temple}</div><h1 class="ad-f-title">${person ? AD_F.fixTitle : AD_F.newTitle}</h1><p class="ad-f-note">${person ? AD_F.fixNote : AD_F.newNote}</p></div>
    ${adFormTableHtml(person)}
    <div class="ad-f-sign"><div>${AD_F.signature}</div><div>${AD_F.date}</div></div>
  </div></section>`;

// A form is one sheet and must never lose a line: a very long address (a wrapped row is taller) shrinks THAT form a little to fit the sheet (CSS zoom, as the phone view does).
// Must run while the view is on screen: a hidden block has no height.
function adFitFormPages(containerId) {
  const room = $("ad-probe").offsetHeight - 6;   // the text height of a sheet, with a little spare
  $(containerId).querySelectorAll(".ad-form-body").forEach((body) => {
    body.style.zoom = "";
    // One pass is not exact (text wraps and rounds differently once it is scaled), so measure again and tighten, a few times at most.
    let zoom = 1;
    for (let pass = 0; pass < 4 && body.scrollHeight * zoom > room; pass++) { zoom *= room / (body.scrollHeight * zoom); body.style.zoom = zoom; }
  });
}

function adBuildFormView() { $("ad-pages-form").innerHTML = adPeople.map(adFormPageHtml).join(""); adFitFormPages("ad-pages-form"); }
function adBuildNewView() { $("ad-pages-new").innerHTML = adFormPageHtml(null); adFitFormPages("ad-pages-new"); }
