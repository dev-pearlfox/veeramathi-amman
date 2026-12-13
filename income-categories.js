// The extra வரவு (income) tables, beside the members button, in display order. ONE copy: the Accounts page builds
// its buttons and tables from it (function-expenses/income.js). The dashboard can load the same file when it
// starts counting these.
// `key` is what is stored in income_entries.kind (functions-dashboard/supabase/schema.sql); never rename a
// key once data exists. Labels and placeholders are wording and can be changed freely.
// `columns` is the table, left to right (the date comes after the amount). `field` is one of: date, name (Tamil name), nameEn (English name), phone,
// amount, receipt (இரசீது எண், income_entries.receipt_no), roll (the person's Roll No., income_entries.roll_no: it links the line to the All tab), note. Each kind lists only the columns it needs (see FIELD_TYPES in function-expenses/income.js).
// `isCarryOver: true` marks last year's leftover money. The dashboard counts it in வரவு/மீதி only when a single
// year is selected; across several years it would count the same rupees twice (once when earned, once carried).
// The table of a tab where a PERSON gives money (திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை and every fund tab): ONE copy, so they
// can never drift apart. A table with an இரசீது எண் column also gets the receipt icon beside the தொகை (function-expenses/receipt-icon.js).
const PERSON_COLUMNS = [
  { field: "receipt", label: "இரசீது எண்" },   // right after S.No, like the Accounts sheet
  { field: "roll", label: "Roll No." },       // the person's Roll No. (1001, D3 ...): the All tab shows this line against that person
  { field: "name", label: "பெயர்", placeholder: "பெயர்" },
  { field: "nameEn", label: "English Name", placeholder: "English Name" },
  { field: "phone", label: "மொபைல் எண்" },
  { field: "amount", label: "தொகை" },
  { field: "date", label: "தேதி" },
  { field: "note", label: "குறிப்பு" },
];
const PERSON_COL_WIDTHS = { roll: 80, name: 220, nameEn: 200, phone: 140, amount: 140, date: 130, receipt: 100, note: 150 };   // 1160 + S.No 70 + delete 50 = the sheet's 1280px

// The THREE tabs திருப்பணி நன்கொடை, நன்கொடை and பௌர்ணமி / முடி காணிக்கை do not SHOW the Roll No. column (owner, 17 Dec). `hidden: true` keeps the column in the data:
// income.js still draws its (invisible) box in every row, so the name list can fill it and the line stays linked to its person on the All tab
// (all-payments.js asks for a `roll` column), and it still gets saved. Only the header, the <col> and the footer skip it. The 80px it used goes to the name
// column, so the table is still the sheet's 1280px. Fund tabs are NOT one of the three: fundKind() below keeps them on PERSON_COLUMNS.
const HIDDEN_ROLL_COLUMNS = PERSON_COLUMNS.map((c) => (c.field === "roll" ? { ...c, hidden: true } : c));
const HIDDEN_ROLL_COL_WIDTHS = { ...PERSON_COL_WIDTHS, name: PERSON_COL_WIDTHS.name + PERSON_COL_WIDTHS.roll };

// The தலைக்கட்டு tab can be switched off for a function in the Dashboard's Add Function popup. It is stored in the same list as the standard வரவு tabs
// (functions.hidden_income_kinds) under this key. While it is there the Accounts page has no தலைக்கட்டு tab and the Dashboard ignores that
// function's ledger money (head tax and everything else typed on the member rows).
const HEAD_TAX_KEY = "head-tax";

const INCOME_KINDS = [
  { key: "carry-forward", label: "முந்தைய இருப்பு",   // money left over from last year's festival
    isCarryOver: true,
    colWidths: { name: 160, amount: 100, date: 140, note: 200 },   // optional: each column's width in px (income.js); without it the name column takes what is left
    totalLabel: "மொத்தம்",
    columns: [
      { field: "name", label: "விவரம்", placeholder: "எ.கா. கடந்த ஆண்டு மீதி" },
      { field: "amount", label: "தொகை" },
      { field: "date", label: "தேதி" },
      { field: "note", label: "குறிப்பு" },
    ] },
  { key: "hundi", label: "உண்டியல்",   // the temple hundi
    colWidths: { name: 160, amount: 100, date: 140, note: 200 },
    totalLabel: "மொத்தம்",
    columns: [
      { field: "name", label: "விவரம்", placeholder: "எ.கா. உண்டியல் திறந்தது" },
      { field: "amount", label: "தொகை" },
      { field: "date", label: "தேதி" },
      { field: "note", label: "குறிப்பு" },
    ] },
  { key: "thirupani", label: "திருப்பணி நன்கொடை",   // temple repair / painting donations
    colWidths: HIDDEN_ROLL_COL_WIDTHS,
    totalLabel: "மொத்த திருப்பணி நன்கொடை",
    columns: HIDDEN_ROLL_COLUMNS },
  { key: "donation", label: "நன்கொடை",   // festival gifts from people outside the house-head list
    colWidths: HIDDEN_ROLL_COL_WIDTHS,
    totalLabel: "மொத்த நன்கொடை",
    columns: HIDDEN_ROLL_COLUMNS },
  { key: "pournami", label: "பௌர்ணமி / முடி காணிக்கை",   // full-moon puja, upkeep, hair offering
    colWidths: HIDDEN_ROLL_COL_WIDTHS,   // the same table as நன்கொடை: who gave, their mobile, the receipt (older rows keep their wording in the பெயர் column)
    totalLabel: "மொத்தம்",
    columns: HIDDEN_ROLL_COLUMNS },
];

// ---------- Fund collections (made by the admin, stored in the fund_collections table: functions-dashboard/supabase/schema.sql) ----------
// A fund collection is a named donation list inside ONE function (e.g. "Land Purchase" in the 2027 function). On the Accounts page it is
// one more tab and works like the நன்கொடை table (same columns); its rows live in income_entries with kind = "fund:<fund id>". Because
// the kind is not in INCOME_KINDS, the Dashboard must NOT add it to the function's வரவு: it asks isFundKind() and shows the fund apart.
const FUND_KIND_PREFIX = "fund:";
const isFundKind = (kind) => String(kind).startsWith(FUND_KIND_PREFIX);
const fundKindKey = (fundId) => FUND_KIND_PREFIX + fundId;
const donationKind = () => INCOME_KINDS.find((k) => k.key === "donation");
// The table definition of one fund, in the shape the Accounts engine (function-expenses/income.js) reads, copied from நன்கொடை.
const fundKind = (fund) => ({ ...donationKind(), key: fundKindKey(fund.id), label: fund.title, totalLabel: "மொத்தம்", isFund: true, columns: PERSON_COLUMNS, colWidths: PERSON_COL_WIDTHS });   // a fund tab keeps its Roll No. column
