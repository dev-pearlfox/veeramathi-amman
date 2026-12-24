// The noticeboard's data: ONE call to the database function noticeboard_board (noticeboard-setup.sql), then the same rules the Accounts Overview uses.
// Who belongs to a function, the order of people and the income tabs come from the shared files (function-rules.js, member-order.js,
// income-categories.js), so the board can never disagree with the Overview. No phone number ever comes back from the database.

const nbClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });   // no session: it never touches the committee's sign-in

const DONOR_PREFIX_NB = "D";   // the same letter as shared.js (that file is Accounts page code, so it is not loaded here)
const nbRoll = (p) => String(p.roll_number ?? (p.donor_no ? DONOR_PREFIX_NB + p.donor_no : ""));
const nbName = (p) => (boardLang === "en" ? p.name_en || p.name : p.name || p.name_en) || "";

// Asks the database. Returns { ok:false } for a number that is not on the list; throws when there is no connection.
async function fetchBoard(phone) {
  const { data, error } = await nbClient.rpc("noticeboard_board", { p_phone: phone });
  if (error) throw error;
  return data;
}

// The money columns of one function, left to right: the head tax (unless the function switched it off), then every income tab where a person gives
// (the ones with a Roll No. column: the same test the Overview uses), then the fund collections of that function.
function boardColumns(data, fn) {
  const hidden = fn.hidden_income_kinds ?? [];
  const kinds = INCOME_KINDS.filter((k) => k.columns.some((c) => c.field === "roll") && !hidden.includes(k.key));
  const funds = data.funds.filter((f) => f.function_id === fn.id).map(fundKind);
  return { headTax: !hidden.includes(HEAD_TAX_KEY), kinds: [...kinds, ...funds] };
}
const kindLabel = (k) => (boardLang === "en" ? BOARD_KIND_EN[k.key] ?? k.label : k.label);

// Everything the view needs for one function: the columns, the rows in Overview order (தலைக்கட்டு tables first, then donors), and which rows are the visitor's.
function boardFor(data, fn) {
  const entries = data.ledger.filter((e) => e.function_id === fn.id);
  const entryOf = Object.fromEntries(entries.map((e) => [e.person_id, e]));
  const paidBy = {};
  data.income.filter((i) => i.function_id === fn.id).forEach((i) => { paidBy[`${i.kind}|${i.roll_no}`] = (paidBy[`${i.kind}|${i.roll_no}`] ?? 0) + Number(i.amount); });
  const cols = boardColumns(data, fn);
  const mine = new Set(data.mine);
  const rows = joinedPeople(data.people, fn, entries).sort(compareMembers).map((p) => {
    const e = entryOf[p.id], head = isThalaikattu(p);
    return {
      person: p, roll: nbRoll(p), isHead: head, mine: mine.has(p.id),
      headTax: !head && !e?.santha_checked ? { state: "none" } : e?.absent ? { state: "absent" }
        : e?.santha_checked ? { state: "paid", amount: Number(e.santha) || Number(fn.santha_amount) } : { state: "unpaid" },
      pays: cols.kinds.map((k) => paidBy[`${k.key}|${nbRoll(p)}`] ?? 0),
    };
  });
  return { cols, rows };
}
