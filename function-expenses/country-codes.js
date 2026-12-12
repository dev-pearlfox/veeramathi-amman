// Country calling codes and the stored form of a mobile number (shared by the Members page, the Accounts page and shared.js).
//
// STORED FORM (nothing in the database changes): an Indian number is the plain 10 digits, as it always was ("9876543210"); a number from
// any other country is "+" + country code + number, no spaces ("+971501234567"). So every old row still means what it meant.
//
// The list has NO code that starts another one (the Caribbean islands share +1 with the USA and Canada and are not listed apart), so a
// stored "+..." number splits into code and number in only one way. country-codes.test is the check: see splitMobile().

const DEFAULT_DIAL = "+91";

// [country, code]. India first (what almost everyone is), then A to Z.
const COUNTRY_CODES = [
  ["India", "+91"],
  ["Afghanistan", "+93"], ["Albania", "+355"], ["Algeria", "+213"], ["Andorra", "+376"], ["Angola", "+244"], ["Argentina", "+54"], ["Armenia", "+374"],
  ["Aruba", "+297"], ["Australia", "+61"], ["Austria", "+43"], ["Azerbaijan", "+994"], ["Bahrain", "+973"], ["Bangladesh", "+880"], ["Belarus", "+375"],
  ["Belgium", "+32"], ["Belize", "+501"], ["Benin", "+229"], ["Bhutan", "+975"], ["Bolivia", "+591"], ["Bosnia and Herzegovina", "+387"], ["Botswana", "+267"],
  ["Brazil", "+55"], ["Brunei", "+673"], ["Bulgaria", "+359"], ["Burkina Faso", "+226"], ["Burundi", "+257"], ["Cambodia", "+855"], ["Cameroon", "+237"],
  ["Canada", "+1"], ["Cape Verde", "+238"], ["Central African Republic", "+236"], ["Chad", "+235"], ["Chile", "+56"], ["China", "+86"], ["Colombia", "+57"],
  ["Comoros", "+269"], ["Congo", "+242"], ["Congo (Democratic Republic)", "+243"], ["Cook Islands", "+682"], ["Costa Rica", "+506"], ["Croatia", "+385"],
  ["Cuba", "+53"], ["Curacao", "+599"], ["Cyprus", "+357"], ["Czech Republic", "+420"], ["Denmark", "+45"], ["Djibouti", "+253"], ["Ecuador", "+593"],
  ["Egypt", "+20"], ["El Salvador", "+503"], ["Equatorial Guinea", "+240"], ["Eritrea", "+291"], ["Estonia", "+372"], ["Eswatini", "+268"], ["Ethiopia", "+251"],
  ["Falkland Islands", "+500"], ["Faroe Islands", "+298"], ["Fiji", "+679"], ["Finland", "+358"], ["France", "+33"], ["French Guiana", "+594"],
  ["French Polynesia", "+689"], ["Gabon", "+241"], ["Gambia", "+220"], ["Georgia", "+995"], ["Germany", "+49"], ["Ghana", "+233"], ["Gibraltar", "+350"],
  ["Greece", "+30"], ["Greenland", "+299"], ["Guadeloupe", "+590"], ["Guatemala", "+502"], ["Guinea", "+224"], ["Guinea-Bissau", "+245"], ["Guyana", "+592"],
  ["Haiti", "+509"], ["Honduras", "+504"], ["Hong Kong", "+852"], ["Hungary", "+36"], ["Iceland", "+354"], ["Indonesia", "+62"], ["Iran", "+98"], ["Iraq", "+964"],
  ["Ireland", "+353"], ["Israel", "+972"], ["Italy", "+39"], ["Ivory Coast", "+225"], ["Japan", "+81"], ["Jordan", "+962"], ["Kazakhstan", "+7"], ["Kenya", "+254"],
  ["Kiribati", "+686"], ["Kosovo", "+383"], ["Kuwait", "+965"], ["Kyrgyzstan", "+996"], ["Laos", "+856"], ["Latvia", "+371"], ["Lebanon", "+961"], ["Lesotho", "+266"],
  ["Liberia", "+231"], ["Libya", "+218"], ["Liechtenstein", "+423"], ["Lithuania", "+370"], ["Luxembourg", "+352"], ["Macau", "+853"], ["Madagascar", "+261"],
  ["Malawi", "+265"], ["Malaysia", "+60"], ["Maldives", "+960"], ["Mali", "+223"], ["Malta", "+356"], ["Marshall Islands", "+692"], ["Martinique", "+596"],
  ["Mauritania", "+222"], ["Mauritius", "+230"], ["Mexico", "+52"], ["Micronesia", "+691"], ["Moldova", "+373"], ["Monaco", "+377"], ["Mongolia", "+976"],
  ["Montenegro", "+382"], ["Morocco", "+212"], ["Mozambique", "+258"], ["Myanmar", "+95"], ["Namibia", "+264"], ["Nauru", "+674"], ["Nepal", "+977"],
  ["Netherlands", "+31"], ["New Caledonia", "+687"], ["New Zealand", "+64"], ["Nicaragua", "+505"], ["Niger", "+227"], ["Nigeria", "+234"], ["Niue", "+683"],
  ["North Korea", "+850"], ["North Macedonia", "+389"], ["Norway", "+47"], ["Oman", "+968"], ["Pakistan", "+92"], ["Palau", "+680"], ["Palestine", "+970"],
  ["Panama", "+507"], ["Papua New Guinea", "+675"], ["Paraguay", "+595"], ["Peru", "+51"], ["Philippines", "+63"], ["Poland", "+48"], ["Portugal", "+351"],
  ["Qatar", "+974"], ["Reunion / Mayotte", "+262"], ["Romania", "+40"], ["Russia", "+7"], ["Rwanda", "+250"], ["Saint Helena", "+290"],
  ["Saint Pierre and Miquelon", "+508"], ["Samoa", "+685"], ["San Marino", "+378"], ["Sao Tome and Principe", "+239"], ["Saudi Arabia", "+966"], ["Senegal", "+221"],
  ["Serbia", "+381"], ["Seychelles", "+248"], ["Sierra Leone", "+232"], ["Singapore", "+65"], ["Slovakia", "+421"], ["Slovenia", "+386"], ["Solomon Islands", "+677"],
  ["Somalia", "+252"], ["South Africa", "+27"], ["South Korea", "+82"], ["South Sudan", "+211"], ["Spain", "+34"], ["Sri Lanka", "+94"], ["Sudan", "+249"],
  ["Suriname", "+597"], ["Sweden", "+46"], ["Switzerland", "+41"], ["Syria", "+963"], ["Taiwan", "+886"], ["Tajikistan", "+992"], ["Tanzania", "+255"],
  ["Thailand", "+66"], ["Timor-Leste", "+670"], ["Togo", "+228"], ["Tokelau", "+690"], ["Tonga", "+676"], ["Tunisia", "+216"], ["Turkey", "+90"],
  ["Turkmenistan", "+993"], ["Tuvalu", "+688"], ["Uganda", "+256"], ["Ukraine", "+380"], ["United Arab Emirates", "+971"], ["United Kingdom", "+44"],
  ["United States", "+1"], ["Uruguay", "+598"], ["Uzbekistan", "+998"], ["Vanuatu", "+678"], ["Vietnam", "+84"], ["Wallis and Futuna", "+681"], ["Yemen", "+967"],
  ["Zambia", "+260"], ["Zimbabwe", "+263"],
];

// Longest first, so a stored number is matched to its code the same way every time.
const DIAL_LIST = [...new Set(COUNTRY_CODES.map(([, dial]) => dial))].sort((a, b) => b.length - a.length || a.localeCompare(b));

// "+1" is the USA and Canada, "+7" Russia and Kazakhstan: one code, more than one country name.
const dialName = (dial) => COUNTRY_CODES.filter(([, d]) => d === dial).map(([name]) => name).join(" / ");

// A stored number -> { dial, national }. Plain digits are India. "+<code><number>" is split at the code; a code that is not on the
// list gives dial "" (the whole text stays in `national` so nothing is lost and the box can say so).
function splitMobile(value) {
  const raw = String(value ?? "").replace(/\s+/g, "");
  if (!raw.startsWith("+")) return { dial: DEFAULT_DIAL, national: raw };
  const dial = DIAL_LIST.find((d) => raw.startsWith(d)) ?? "";
  return { dial, national: dial ? raw.slice(dial.length) : raw };
}

// A code and a typed number -> the stored text. India (or no code) stays the plain digits; blank stays blank.
function joinMobile(dial, national) {
  const digits = String(national ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return !dial || dial === DEFAULT_DIAL ? digits : `${dial}${digits}`;
}

// What a clerk typed in the number box, with the code picked next to it. A number typed with its own "+code" wins over the picker
// (pasting "+971 50 123 4567" works whatever the picker says); "+91 98765 43210" becomes the plain India form.
function fullMobile(dial, typed) {
  const raw = String(typed ?? "").replace(/[^\d+]/g, "");
  if (!raw.startsWith("+")) return joinMobile(dial, raw);
  const own = splitMobile(raw);
  return own.dial ? joinMobile(own.dial, own.national) : raw;
}

// How the number reads in the box next to the code: India as 98765 43210 (as always), another country as plain digits.
const groupNational = (dial, national) =>
  (!dial || dial === DEFAULT_DIAL) && national.length > 5 && !national.startsWith("+") ? `${national.slice(0, 5)} ${national.slice(5)}` : national;
