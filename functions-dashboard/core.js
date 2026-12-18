// Loaded first. The Supabase client and the tiny helpers every other dashboard script uses.
// The dashboard keeps its session under its OWN storage key. The Accounts page uses Supabase's default key, so
// signing in on one page never signs you in on the other (they have different passwords).
const client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storageKey: "veeramathi-dashboard-auth" } });

const $ = (id) => document.getElementById(id);

// True when the person asked their OS for less motion: the count-up and the charts then skip their animation (entrance.css does the same for CSS).
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// How long (ms) the page block holding `el` waits before it rises in during the landing (entrance.css); 0 at any other time. Lets that
// block's numbers and charts start when the block shows, instead of all of them starting at once.
function landingDelayMs(el) {
  if (!document.body.classList.contains("app-entering")) return 0;
  const block = el && el.closest(".page > .section > *");
  return block ? parseFloat(getComputedStyle(block).animationDelay) * 1000 || 0 : 0;
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function setStatus(id, message, isError) {
  const el = $(id);
  el.textContent = message || "";
  el.className = "status " + (isError ? "error" : "ok");
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function money(n) {
  return formatRupees(n);   // ../money-format.js: Indian grouping and the rupee sign + thin space, the same as the Accounts page
}
