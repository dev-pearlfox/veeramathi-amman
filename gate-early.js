// Shows the login card at once for a visitor who is not signed in (shared by Accounts and Admin; owner report: on a friend's laptop the card, the logo and the
// PearlFox name came very late). The card is born invisible (.gate-pending) and app.js reveals it, but app.js is the LAST of about 60 scripts, so on a slow
// connection that took seconds. Nothing is saved in the browser for a first visit, so there is no session to look for and the card can show now.
// Until app.js is ready the Login button is dimmed and off (a form submitted by the browser itself would put the password in the address bar);
// app.js's revealGate() switches it on. Loaded with `async` right after the gate, so it does not wait for the other scripts and does not hold the page.
// data-key on the script tag = the name of the saved login (Admin has its own); without it, any Supabase login saved by the Accounts pages counts.
(() => {
  const gate = document.getElementById("gate"), form = document.getElementById("gate-form");
  const button = form && form.querySelector('button[type="submit"]');
  if (!gate || !button || !gate.classList.contains("gate-pending")) return;   // not there, or app.js was quicker and has already revealed it
  const key = document.currentScript && document.currentScript.dataset.key;
  let saved;
  try {
    saved = key ? localStorage.getItem(key) !== null : Object.keys(localStorage).some((name) => /^sb-.+-auth-token$/.test(name));
  } catch { return; }   // storage blocked: leave it to app.js
  if (saved) return;   // someone may be signed in: app.js decides, as before
  button.disabled = true;
  form.addEventListener("submit", (event) => event.preventDefault());   // app.js adds the real handler later
  gate.classList.remove("gate-pending");
})();
