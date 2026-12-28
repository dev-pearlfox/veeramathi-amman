// The WhatsApp thumbnail sheet: the FIRST page of the "Rich Festive" PDF (invitation.js adds it in front of the booklet's pages for that print only). WhatsApp shows the first
// page of a PDF as the picture of the file, so this sheet is built to be seen small: the Amman photo in the middle, the title on the left, the invitation and the festival on the right, nothing else.
// 12 x 3.65 in: WhatsApp shows only a wide strip (about 3.3 to 1) from the TOP of page 1 and cuts the rest (seen on the owner's WhatsApp, 20 Dec), so the sheet is that strip. The wording is INV_TEXT.thumb
// (invitation-text.js), the look is invitation-thumb.css. The photo is the 1080 x 1457 original (over 400 pixels per inch here), not the 740 px one of the cover.

const INV_THUMB_W_IN = 12;   // the sheet's width in inches: the same 12in as .inv-thumb in invitation-thumb.css (Show pages shrinks it to the window with this, invitation.js)

const INV_THUMB_ORNAMENT = `<div class="inv-th-orn" aria-hidden="true">
  <img class="inv-th-wing inv-th-wing-left" src="invitation/gold-wing.svg" alt="" /><img class="inv-th-dot" src="invitation/gold-center.svg" alt="" /><img class="inv-th-wing" src="invitation/gold-wing.svg" alt="" />
</div>`;

// The sheet for one function (the booklet invites to the festival of the year AFTER the accounts year, invFestival()).
function invThumbPage(f) {
  const t = INV_TEXT.thumb;
  const sheet = document.createElement("section");
  sheet.className = "inv-thumb";
  sheet.innerHTML = `
    ${["t", "b", "l", "r"].map((side) => `<i class="inv-th-line inv-th-line-${side}"></i>`).join("")}
    ${["tl", "tr", "bl", "br"].map((c) => `<img class="inv-th-corner inv-th-corner-${c}" src="invitation/corner-gold.png" alt="" />`).join("")}
    <div class="inv-th-stage"><img src="invitation/amma-hd.jpg" alt="" /></div>
    <div class="inv-th-col">
      <div class="inv-th-mark">${escapeHtml(t.mark)}</div>
      <h1 class="inv-th-title">${escapeHtml(t.title)}</h1>
      ${INV_THUMB_ORNAMENT}
      <div class="inv-th-badge">${escapeHtml(`${f.name} - ${invFestival(f).year}`)}</div>
      <h2 class="inv-th-invite">${escapeHtml(t.invite)}</h2>
    </div>`;
  return sheet;
}

// The PDF's file name: "ஸ்ரீ வீரமாத்தி அம்மன் அழைப்பிதழ் - தை திருவிழா - 2027" (the function label with a dash, like the receipt: owner, 26 Dec).
const invShareFileName = (f) => INV_TEXT.shareFileName.replace("{festival}", f.name).replace("{year}", invFestival(f).year);
