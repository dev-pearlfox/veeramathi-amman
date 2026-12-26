// The fixed wording of the invitation booklet (everything that is NOT filled from the database), retyped from the
// printed 2026 booklet (Invitation-softcopy/). ONE place, so it can be proofread and changed without touching the layout.
// Every page is editable in the preview before printing; what is typed there is for that print only. To change the
// starting wording for good, change it here. `year` is the function's year (the accounts year being printed).
// Phone numbers and names below were read off a picture: please proofread them once.

const INV_TEXT = {
  // Page 1: the cover. The invitation is for the NEXT festival after the accounts year being printed (the 2026 accounts
  // booklet invites to the 2027 Thai festival), see invFestival() in invitation-cover.js.
  coverMark: "உ",   // the small Pillayar suzhi above the title (added in the 2026 final proof)
  coverTitle: "ஸ்ரீ வீரமாத்தி அம்மன் துணை",
  coverMotto: "குலதெய்வ வழிபாடு !&nbsp; குலத்திற்கே மேம்பாடு !!",
  coverInvite: "ஸ்ரீ வீரமாத்தி அம்மன் குல தெய்வ வழிபாடு அழைப்பிதழ்",
  coverVerse: [
    "ஓமலூர் சரபங்கா நதிக்கரையில் சாந்தமாய் வீற்றிருக்கும் தாயே !",
    "நந்தி வாகனத்தை உடையவளே !",
    "சேலம் கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்",
    "மும்முடியர் குலதெய்வமாய் அருள்புரியும் அன்னையே !",
    "உன்னை நாடிவரும் பக்தருக்கு உறுதுணையாய் நிற்பவளே !",
    "ஓம் ஸ்ரீ வீரமாத்தி அம்மனே ...!",
    "எங்கள் குலம் காத்து அருள்வாயே ...!!",
  ],

  // The WhatsApp thumbnail sheet (invitation-thumb.js): the FIRST page of the Rich Festive PDF, a 12 x 3.65 in banner. WhatsApp shows only a wide strip (about 3.3 to 1) from the top of
  // page 1 as the picture of the file (seen on the owner's WhatsApp, 20 Dec), so the sheet IS that strip: nothing on it is cropped. The wording is taken from the cover verse above.
  // The badge under the invitation line is "{festival name} - {year}" (e.g. தை திருவிழா - 2027), the dash like the receipt (owner, 26 Dec).
  thumb: {
    mark: "உ",
    title: "ஸ்ரீ வீரமாத்தி அம்மன் துணை",   // on ONE line
    invite: "அழைப்பிதழ்",   // just the one word; the festival badge sits above it
  },
  // The default file name of the Rich Festive PDF (the print dialog's "Save as"; WhatsApp shows it under the picture). {festival} = the function's name, {year} = the festival year.
  shareFileName: "ஸ்ரீ வீரமாத்தி அம்மன் அழைப்பிதழ் - {festival} - {year}",

  // Page 2: the invitation letter. `{tamilYear}` and `{date}` are filled in from the year (invFestival()).
  letterGreeting: "அன்புடையீர், வணக்கம்",
  letterLines: [
    "நிகழும் மங்களகரமான {tamilYear} வருடம் தை மாதம் 2–ம் நாள்",
    "<b>{date}</b>, சேலம் மாவட்டம், ஓமலூர், பங்களா தோட்டம்",
    "சரபங்கா நதிக்கரையில் வீற்றிருக்கும் நமது 24 மனை தெலுங்கு செட்டியார்",
    "மும்முடியர் குலதெய்வமாகிய <b>ஸ்ரீ வீரமாத்தி அம்மனுக்கு குல தெய்வ வழிபாடு</b>",
    "<b>சிறப்பு அலங்காரத்துடன் சிறப்பு பூஜைகள்</b> நடைபெற உள்ளதால்,",
    "நமது குல அனைத்து பங்காளிகள், மாமன்மார்கள், மைத்துனர்கள், உற்றார்,",
    "உறவினர்கள் மற்றும் ஊர் பொதுமக்கள் அனைவரும் கலந்து கொண்டு விழாவினை சிறப்பித்து",
    "அம்மன் அருள்பெற வேண்டுமாய் அன்புடன் அழைக்கின்றோம்.",
  ],
  letterSignoff: ["இப்படிக்கு : <b>நிர்வாகக்குழு,</b>", "சேலம், கன்னங்குறிச்சி 24 மனை தெலுங்கு செட்டியார்", "மும்முடியர் குல அனைத்து பங்காளிகள்"],
  letterContactLabel: "தொடர்புக்கு :",
  letterContacts: [["D.S.சந்தோஷ்குமார்", "98427 32093"], ["V.கமலகண்ணன்", "96000 67233"]],
  letterPeople: [
    "பூசாரியார் : J.செந்தில்குமார், கன்னங்குறிச்சி, செல் : 79040 53505",
    "கோவில் அர்ச்சகர் : சிவ ஸ்ரீ கா. தேவராஜசிவம் <small>M.A., B.Ed.,</small> ஓமலூர் செல் : 75023 50014",
  ],
  headTaxTitle: "தலைக்கட்டு வரி ரூ.2001/-",
  headTaxLines: [
    "முடி காணிக்கை செலுத்துதல், காது குத்துதல் நிகழ்ச்சிகளுக்கு ரூ.201/- ம்,",
    "திருமணம் போன்ற சுப நிகழ்ச்சிகளுக்கு ரூ.1001/- ம், காணிக்கையாக",
    "செலுத்தி ரசீது பெற்றுக்கொள்ளவும். மேலும் அன்பளிப்பு வழங்கும் பக்தர்கள்",
    "ரசீது பெற்றால் மட்டுமே அழைப்பிதழில் பெயர் இடம் பெறும்",
    "என்பதை அன்புடன் தெரிவித்துக்கொள்கிறோம்.",
  ],
  programTitle: "நிகழ்ச்சி நிரல்",
  program: [   // [time, what]
    ["காலை<br>8.10 மணியளவில்", "<b>பூஜை கூடை எடுத்தல்</b><br><small>இடம் : அருள்மிகு பெரியமாரியம்மன் கோயில், கன்னங்குறிச்சி</small>"],
    ["காலை 08.00 மணிமுதல்<br>10.00 மணி வரை", "<b>ஸ்ரீ வீரமாத்தி அம்மன்</b><br><b>கோயில் வளாகத்தில் காலை சிற்றுண்டி</b> வழங்கப்படும்."],
    ["காலை<br>11.05 மணியளவில்", "<b>சக்தி அழைத்தல், பால்குடம் எடுத்தல்</b><br><small>இடம் : சின்னம்மாள் கோயில் அருகில் உள்ள விநாயகர் கோயில், ஓமலூர்</small>"],
    ["காலை 12.15 மணிக்கு", "<b>சிறப்பு அபிஷேகம்</b> நடைபெறும்."],
    ["மதியம் 01.30 மணிக்கு<br>மேல் 02.00 மணிக்குள்", "<b>அருள்வாக்கு கேட்டல்</b>"],
    ["மதியம் 3.18 மணியளவில்", "<b>சிறப்பு அலங்காரம், மகா தீபாராதனை</b> நடைபெறும்."],
    ["மாலை 4.45 மணியளவில்", "<b>பிறந்த வீட்டு பெண்களுக்கு மடிகட்டுதல்.</b>"],
  ],
  programNote: "மதியம் 1.00 மணி அளவில் கோயில் வளாகத்தில் <b>அன்னதானம்</b> நடைபெறும்.",

  // Page 3: the annadhanam family, the thirupani appeal and who to call.
  annadhanamTitle: "அன்னதானம் வழங்கும் குடும்பத்தினர்",
  annadhanamLines: [
    "கன்னங்குறிச்சி தெய்வத்திரு. <b>P.கேசவராஜன்</b> - திருமதி.<b>சித்ரா</b> <small>குடும்பத்தினர்</small>",
    "<b>மகன் : K.சுதர்சன் - கலையரசி</b> <small>குடும்பத்தினர்</small>",
    "<b>பேத்திகள் : KS.விஜயவர்ஷினி, KS.விஜிவிருத்திகா</b>",
    "<b>மகன் : K.அருண்குமார் - விமலவாணி</b> <small>குடும்பத்தினர்</small>",
    "<b>பேரன்கள் : A.ராகுல்ராஜ், A.சாய்ஷாலினி</b>",
  ],
  thirupaniTitle: "கோயில் திருப்பணிக்கு (பெயிண்டிங்) நன்கொடை அளித்தவர்கள்",
  appeal: [
    "வீரமாத்தி அம்மன் திருக்கோயில் எதிரில் உள்ள 1000 சதுரடி",   // the eight lines of the printed page
    "இடம் மண்டபம் கட்டுவதற்கு இடம் வாங்க இருப்பதால் அதற்கு",
    "ரூ.35,00,000/- வரை தேவைப்படுகிறது. ஆகையால்",
    "பங்காளிகள் தலைக்கட்டு சுமார் ரூ.40,000/- நிர்ணயம் செய்யப்பட்டுள்ளது.",
    "எனவே பங்காளிகள் மற்றும் உறவினர்கள், நண்பர்கள் நன்கொடை",
    "அளிக்கலாம். மேலும் தலைக்கட்டு செலுத்தும் பங்காளிகள் பெயர்கள்",
    "கல்வெட்டில் பதியப்படும். நன்கொடை அளித்து அம்மன்",
    "அருள்பெற வேண்டுகிறோம்...",
  ],
  signoff: "இப்படிக்கு : நிர்வாகக்குழு",
  // Page 12 (it was on page 3 until the 2026 Final proof): who to call about the land donations. One row = the left
  // column (name, number), then the right column (name, number), in the order the proof prints them.
  contactsTitle: "நிலம் வாங்குவது சம்பந்தமாக நன்கொடை தொடர்புக்கு",
  contacts: [
    ["P.ஜெகநாதன்", "94433 43530", "D.S.சந்தோஷ்குமார்", "98427 32093"],
    ["KRS.முரளிதரன்", "97895 40090", "V.கமலகண்ணன்", "96000 67233"],
    ["M.சிவக்குமார்", "94442 04720", "D.துளசிராம்", "96266 02083"],
    ["P.அசோகன்", "99441 73795", "P.பிரேம்குமார்", "98656 73943"],
    ["S.குமார்<small>(சிவம் செட்டியார்)</small>", "93447 10033", "S.கணேசன்", "98408 87643"],
  ],

  // Page 12: the temple's running costs, typed per accounts year (there is no database field for them, by the owner's
  // decision). They are added on top of the festival expenses from the database: the "மொத்த செலவுகள்" row, the total expenses and
  // the closing balance all include them. A year with no entry prints "-" for all three and the totals are the festival expenses.
  // These three amounts are ALSO expense lines in the database (so the Dashboard balance matches the printed booklet). Page 12 shows them on their
  // own rows and takes them out of the festival row; it does not add them again. A year that is not listed here just prints its expense list.
  templeCosts: {
    2026: { iyer: 65000, cleaners: 26000, abhishekam: 45740 },   // Iyer salary + bonus, cleaners' salary + bonus, abhishekam items + upkeep + garlands + annadhanam
  },

  // The designer's credit under page 12, outside the frame: this text, then the PearlFox logo picture (invitation-pages.js).
  creditLabel: "Powered By",

  // Page 12: the requests to devotees (numbered 1, 2, 3, as in the Final proof).
  requestsTitle: "பக்தர்களுக்கு அன்பான வேண்டுகோள் :",
  requests: [
    ["1.", "பால்குடம் எடுக்கும் பக்தர்கள் அனைவரும் அவர்கள் <b>தம் சொந்த பொறுப்பில் குடம் மற்றும் பால்</b> கொண்டு வருமாறு அன்புடன் கேட்டுக்கொள்ளப்படுகிறது."],
    ["2.", "அனைத்து பங்காளிகளும் <b>மஞ்சள் வேஷ்டியும், பெண்கள் அனைவரும் மெரூன் கலர் புடவையும்</b> அணிந்து வருமாறு அன்புடன் கேட்டுக்கொள்கிறோம்."],
    ["3.", "புதிதாக திருமணம் ஆனவர்கள் நிர்வாகத்திடம் பதிவு செய்து தலைகட்டு வரி 2001/– செலுத்தவும்."],
  ],

  // Page 11: the closing line under the expense list. The year is four years on from the one being printed.
  annadhanamCall: (year) => `${year + 4}-ம் ஆண்டு தை திருவிழாவிற்கு<br>அன்னதானம் வழங்க விருப்பமுள்ளவர்கள் கோவில்<br>நிர்வாக குழுவினரிடம் பெயர் பதிவு செய்து<br>கொள்ளுமாறு<br>அன்புடன் கேட்டுக்கொள்கிறோம்...`,   // the five lines of the printed page

  // Pages 4 to 9: how many rows of each numbered list go on each printed page, by accounts year (the 2026 Final proof: the designer fits a
  // different number of rows on each page, and the rows are taller on a page with fewer). A page's rows then stretch or squeeze to fill it
  // (invFitRows). A year (or a list) with no entry is flowed by height instead. Rows beyond the last number go on one more page.
  pageRows: {
    2026: { payers: [33, 34, 19], donors: [12, 37, 42, 41] },   // the proof's page 7 numbers 13 to 48 but prints "20" twice, so it has 37 rows
  },

  // Pages 6 to 9: the donors in the order the 2026 Final proof prints them, by receipt number, page by page (the designer put some of the
  // 500 to 510 amounts in receipt order, not amount order). A year with no list, and any donor not in the list, goes by amount, then receipt.
  donorOrder: {
    2026: [
      688, 874, 687, 829, 692, 879, 682, 700, 794, 827, 709, 791,
      713, 685, 769, 871, 872, 651, 667, 669, 670, 671, 677, 680, 690, 725, 758, 766, 767, 768, 792, 813, 821, 832, 888, 891, 893, 774, 708, 715, 723, 836, 851, 812, 730, 762, 653, 657, 672,
      793, 673, 693, 694, 696, 701, 702, 703, 706, 707, 710, 717, 719, 720, 726, 729, 760, 765, 773, 778, 721, 722, 780, 795, 801, 808, 809, 810, 814, 815, 818, 822, 859, 825, 826, 828, 831, 833, 856, 857, 862, 863,
      898, 817, 868, 869, 875, 876, 880, 882, 886, 892, 896, 897, 660, 819, 820, 860, 716, 785, 786, 802, 698, 678, 867, 885, 894, 797, 798, 699, 704, 711, 712, 733, 759, 800, 834, 731, 697, 799, 824, 855, 695,
    ],
  },

  // Page 10, Rich Festive only: which picture (invitation/gifts/NAME.jpg) goes on a gift's card. The FIRST line whose word is in the item's text wins, so the
  // special words come first (the coconut-breaking stand before the coconut, the lemon before "fruit"). No match = the gift box. New year, new gift: add a line here.
  giftPictures: [
    ["ஸ்டேண்ட்|ஸ்டாண்ட்", "coconut-stand"], ["கிரீடம்|கிரிடம்", "crown"], ["அழைப்பிதழ்", "invitation"], ["EB", "eb-bill"], ["கரும்பு", "sugarcane"], ["பம்பை", "pambai"],
    ["மஞ்சள் பை|தாலி கயிறு", "prasada-bag"], ["குங்குமம்", "kungumam"], ["தேங்காய்", "coconut"], ["Water|தண்ணீர்", "water"], ["பட்டுப்புடவை|பட்டு புடவை", "saree-silk"],
    ["புடவை", "sarees"], ["பொங்கல்", "pongal"], ["நெய்", "ghee"], ["புளியோதரை", "puliyodharai"], ["எலுமிச்சை", "lemon"], ["பூஜை தட்டு|பாத்திரங்கள்", "pooja-set"],
    ["பஞ்சாமிர்தம்", "panchamirtham"], ["மாலை|பூக்கள்", "flowers"], ["வாழை", "banana"], ["லைட்", "focus-light"], ["பக்கெட்", "bucket"], ["ஸ்டூல்", "stool"],
    ["காலை சிற்றுண்டி|அன்னதானம்", "breakfast"], ["விளக்கு", "lamp"], ["கற்பூரம்|சாம்பிராணி|ஊதுபத்தி", "camphor"], ["பால்", "milk"], ["பழ", "fruits"], ["அரிசி", "rice"],
  ],

  // Page 10: gifts in kind, by accounts year: [item, who gave it]. A new line inside a cell is "\n"; *name* marks the bold part (the donor's initial and name; titles, relations and places stay plain), {place} marks a place (with its leading comma or space inside the braces).
  // The Rich Festive print hides the places and the titles Thiru. / Thirumathi. (found by themselves); every other print shows them. Typed in from the
  // 2026 Final proof, one proof row per line. Three spellings are deliberately NOT the proof's (owner's decision, the
  // designer was told): Kamalakannan with one க, Osur (not Ogur), Sukanthi Rangaraj. A year with no entry prints a blank table.
  gifts: {
    2026: [
      ["உற்சவர் வெள்ளி கிரீடம்", "திரு. *M.பாபுமுருகன் செட்டியார்* - திருமதி. *சுசீலா* குடும்பத்தார், குடும்பத்தினர்"],
      ["காலை சிற்றுண்டி\nஅன்னதானம் - 2026", "திரு. *V.கமலகண்ணன் செட்டியார்* - திருமதி. *S.K.சுவர்ணலதா* குடும்பத்தார்{, குகை, சேலம்.}"],
      ["2026-ம் ஆண்டு\nதிருவிழா அழைப்பிதழ்", "திரு. *K.R.S.மகேஷ் செட்டியார்* - திருமதி. *M.ஜானகி* குடும்பத்தார்{, திண்டுக்கல்.}"],
      ["2026-ம் ஆண்டுக்கான\nEB Bill கட்டணம் அன்பளிப்பு", "திரு. *P.பிரேம்குமார்* - திருமதி. *P.யோகேஸ்வரி* குடும்பத்தினர்{, ஈரோடு}\nமகன்கள் : *P.Y.விசாகமித்ரன்*, *P.Y.ரித்வீக்மித்ரன்*"],
      ["கரும்பு கட்டு, மரிக்கொழுந்து", "திருமதி. *P.செல்வி பாண்டியராஜன்*{ கன்னங்குறிச்சி.}"],
      ["பம்பை அன்பளிப்பு", "திருமதி. *K.ரேவதி*, *K.R.வருண்குமார்*{ கன்னங்குறிச்சி}"],
      ["பிரசாத திருநீறு பாக்கெட்\nமஞ்சள் பை, தாலி கயிறு", "திரு. *A.ரவிக்குமார் செட்டியார்* - திருமதி. *திலகவதி*{ ஈரோடு}"],
      ["மஞ்சள், குங்குமம், கயிறு, திருநீர்", "திரு. *R.ஹரிஸ் ராஜசேகரன்*, திரு. *R.விஜயராகவன்*{ ஈரோடு}"],
      ["101 பூஜை தேங்காய்", "திருமதி. *S.S.நந்தினி* த/பெ. *செந்தில்குமார்*, *சுகன்யா* குடும்பத்தினர்{, க.குறிச்சி}"],
      ["300 ML Water Bottle 1000 Nos", "திரு. *அனந்தகுமார்* த/பெ.*செந்தில்குமார்* Aqua Sailem{, மாமாங்கம்}"],
      ["பட்டுப்புடவை, துவாரசக்தி புடவை\n& வஸ்திரங்கள் & வீரமாத்தி\nஅம்மன் வெட்டிவேர் மாலை", "திரு. *M.சிவக்குமார் செட்டியார்* - திருமதி. *பங்கஜவள்ளி*, குடும்பத்தார்{, ஓசூர்}"],
      ["சாமி புடவைகள்", "திரு. *R.வெங்கடேஸ்வரன்* - திருமதி. *விஜயபிரியா*, குடும்பத்தார்{, குகை, சேலம்.}\nதிரு. *D.V.மதனகோபாலன் செட்டியார்* - *M.ராஜேஸ்வரி* குடும்பத்தார்{, சேலம்.}\nதிருமதி. *சுகந்தி ரங்கராஜ்*{ ஈரோடு}, திரு. *வேல்முருகன்* - *மஞ்சுளா*{ வாழப்பாடி}\nதிரு. *சுகுமார்*{ சேலம்}, *Y.தருண்* த/பெ.*யுவராஜ்* குடும்பத்தார்{, பொள்ளாச்சி}"],
      ["பொங்கல் பிரசாதம்", "திரு. *D.V.மதனகோபாலன் செட்டியார்* - திருமதி. *ராஜேஸ்வரி*, குடும்பத்தார்{, குகை, சேலம்.}\nதிரு. *K.சத்தியமூர்த்தி* - *M.மஞ்சு*, மாஸ்டர். *தக்ஷன்*{ திருச்சி.}\nதிரு. *G.கோவாசிங்* - *சாரதி*{, உடுமலைப்பேட்டை}"],
      ["நெய் 2 கிலோ அன்பளிப்பு", "திரு. *S.தங்கராஜ்* - *அமுதா*{, ஈரோடு}"],
      ["புளியோதரை பிரசாதம்", "திரு. *J.செந்தில்குமார்* - திருமதி. *சுகன்யா* குடும்பத்தினர்{, கன்னங்குறிச்சி}"],
      ["எலுமிச்சைபழம் 1 மூட்டை", "திரு. *S.J.கிருத்திக்* த/பெ.*சந்தோஷ்குமார்* - *ஜானகி* குடும்பத்தினர்{, சேலம்}"],
      ["பூஜை தட்டு பாத்திரங்கள்", "திரு. *K.S.நந்தனா* த/பெ.*கமலகண்ணன்* - *சுவர்ணலதா* குடும்பத்தினர்{, சேலம்}\nதிரு. *ரித்தீஸ்வரன்*, *வெற்றிவேலன்*, *ஜஸ்வர்யகீதா*{ கன்னங்குறிச்சி}"],
      ["பஞ்சாமிர்தம் பிரசாதம்", "திருமதி. *மல்லிகா* - *பாலகிருஷ்ணன்* குடும்பத்தினர்{, ஈரோடு}"],
      ["மாலைகள் மற்றும் பூக்கள்", "திருமதி. *ஜெயந்தி ராமலிங்கம்*, *நீர்மல்* - *பிரியங்கா* குடும்பத்தினர்{, சேலம்.}\nதிரு. *V.கமலகண்ணன்* - *சுவர்ணலதா* குடும்பத்தினர்{, சேலம்.}"],
      ["வாழைமரம் 1 ஜோடி\nவாழைத்தார் 2 தார்", "திரு. *K.பாலசுப்ரமணியன்* - *மகாலட்சுமி* குடும்பத்தினர்{, மேட்டூர்}\nதிரு. *K.B.அசோக்* - *சௌந்தர்யா* குடும்பத்தினர்{, சென்னை}"],
      ["போக்கஸ் லைட் - 2", "திரு. *S.கணேசன்* த/பெ. *சதாசிவம் செட்டியார்* குடும்பத்தினர்{, சென்னை}"],
      ["பெரியமாரியம்மன் கோவில்\nபடிபூஜை செலவிற்காக மற்றும்\nதேங்காய் உடைக்கும் ஸ்டேண்ட்", "திரு. *U.மாதேஸ்வரன்* - *நீலாவதி*{, கன்னங்குறிச்சி}"],
      ["எவர்சில்வர் பக்கெட் - 3", "திரு. *KRS.தீப்திமுரளிதரண்*{, சின்னமுனியப்பன் கோவில்}"],
      ["இரும்பு ஸ்டூல் - 2", "திரு. *B.ரமேஷ்குமார்* - *தீபா* ஸ்ரீ கிருஷ்ணா பர்னிச்சர்{, சேலம்.}"],
    ],
  },
};
