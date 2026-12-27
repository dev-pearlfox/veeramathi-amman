// Every word the noticeboard shows, in Tamil and English. ONE place: board-view.js and board-login.js call t("key").
// Names of the income tabs come from ../income-categories.js (Tamil); BOARD_KIND_EN gives their English wording.
const BOARD_TEXT = {
  ta: {
    title: "ஸ்ரீ வீரமாத்தி அம்மன் துணை", subtitle: "வரவு அறிவிப்புப் பலகை",
    gateHead: "உங்கள் மொபைல் எண்ணை உள்ளிடவும்", gateHint: "எண் பதிவில் இருந்தால் மட்டும் உள்ளே செல்லலாம்.",
    mobile: "மொபைல் எண்", enter: "உள்ளே செல்", checking: "சரிபார்க்கிறது...",
    notFound: "இந்த எண் பதிவில் இல்லை. குழுவைத் தொடர்பு கொள்ளவும்.", tooShort: "சரியான மொபைல் எண்ணை உள்ளிடவும்.",
    offline: "இணைப்பு இல்லை. சிறிது நேரம் கழித்து மீண்டும் முயலவும்.",
    locked: "பல முறை தவறான எண் உள்ளிடப்பட்டது. சிறிது நேரம் கழித்து மீண்டும் முயலவும்.", lockedWait: "மீண்டும் முயலலாம்: {time}",
    logout: "வெளியேறு", gallery: "Gallery", back: "பலகை",
    mine: "உங்கள் விவரம்", search: "பெயர் அல்லது Roll No. தேடுக", roll: "Roll No.", rollToggle: "Roll No.", name: "பெயர்",
    headTax: "தலைக்கட்டு வரி", paid: "செலுத்தப்பட்டது", notPaid: "செலுத்தவில்லை", absent: "வெளியூர்", noTax: "இல்லை",
    donors: "நன்கொடையாளர்கள்", family: "தலைக்கட்டு அட்டவணை", people: "பேர்", noRows: "பொருந்தும் பெயர் இல்லை.",
    noFunction: "இன்னும் விழா எதுவும் இல்லை.",
    galleryHead: "படங்கள்", noPhotos: "படங்கள் விரைவில் சேர்க்கப்படும்.", close: "மூடு", prev: "முந்தையது", next: "அடுத்தது",
  },
  en: {
    title: "Sri Veeramathi Amman Thunai", subtitle: "Income noticeboard",
    gateHead: "Enter your mobile number", gateHint: "You can enter only if the number is on our list.",
    mobile: "Mobile number", enter: "Enter", checking: "Checking...",
    notFound: "This number is not on our list. Please contact the committee.", tooShort: "Please enter a valid mobile number.",
    offline: "No connection. Please try again in a moment.",
    locked: "Too many wrong numbers were tried. Please wait a while and try again.", lockedWait: "You can try again in {time}",
    logout: "Log out", gallery: "Gallery", back: "Board",
    mine: "Your details", search: "Search name or Roll No.", roll: "Roll No.", rollToggle: "Roll No.", name: "Name",
    headTax: "Head tax", paid: "Paid", notPaid: "Not paid", absent: "Away", noTax: "n/a",
    donors: "Donors", family: "Family table", people: "members", noRows: "No matching name.",
    noFunction: "No function yet.",
    galleryHead: "Gallery", noPhotos: "Photos will be added soon.", close: "Close", prev: "Previous", next: "Next",
  },
};
const BOARD_KIND_EN = { thirupani: "Thirupani donation", donation: "Donation", pournami: "Pournami / Mudi kanikai" };

const LANG_KEY = "nb-lang";   // the language chosen on this device: UI state only
let boardLang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "ta";
const t = (key) => BOARD_TEXT[boardLang][key] ?? key;
function setBoardLang(lang) { boardLang = lang === "en" ? "en" : "ta"; localStorage.setItem(LANG_KEY, boardLang); document.documentElement.lang = boardLang; }
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
