// The amount in English words for the receipt, the way the printed receipt book has it: 1001 -> "Rupees One Thousand One Only".
// Indian places (Thousand, Lakh, Crore). Returns "" for an amount that is not a whole number of rupees, or is zero or negative, so the receipt just leaves
// the line out and never prints something wrong.
const WORDS_UNDER_20 = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const WORDS_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const WORDS_PLACES = [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"], [100, "Hundred"]];

function wordsUnder100(n) {
  return n < 20 ? WORDS_UNDER_20[n] : `${WORDS_TENS[Math.floor(n / 10)]} ${WORDS_UNDER_20[n % 10]}`.trim();
}

function wordsBelowCrores(n) {
  for (const [size, name] of WORDS_PLACES) {
    if (n >= size) return `${wordsBelowCrores(Math.floor(n / size))} ${name} ${wordsBelowCrores(n % size)}`.trim();
  }
  return wordsUnder100(n);
}

function amountInWords(amount) {
  const n = Number(amount);
  if (!Number.isInteger(n) || n < 1 || n >= 1e9) return "";
  return `Rupees ${wordsBelowCrores(n)} Only`;
}
