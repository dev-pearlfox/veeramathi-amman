// Signs this browser out after a while with no touch, key, click or scroll (SEC-011): a phone or laptop left open must not stay signed in for ever.
// Loaded LAST on the pages that have a login (Accounts, Members, Mobile-missing list, Admin): it needs the page's own `client` (the Supabase client).
//   data-site     = which login this is ("accounts" is shared by the three Accounts pages, "dashboard" is the Admin page); also names the saved time.
//   data-minutes  = how long a quiet page is allowed.
// - The last-activity time lives in localStorage, so a second tab of the same login that is in use keeps the first one signed in.
// - Time keeps running while a phone sleeps: when it wakes (visibilitychange / pageshow / focus), or on the first tap after, the check runs BEFORE anything
//   counts as activity, so a sleeping phone cannot be kept alive by the tap that wakes it.
// - Signs out THIS browser only ({scope: "local"}): the committee shares one login, a global sign-out would kick everyone else off within the hour.
// - Does nothing when nobody is signed in (no reload loop on the login card).
// - After the reload the login card says why (the note is kept for one reload only).
(() => {
  const tag = document.currentScript;
  const minutes = Number(tag && tag.dataset.minutes), site = tag && tag.dataset.site;
  if (!(minutes > 0) || !site) return;
  const LIMIT = minutes * 60 * 1000, KEY = "veeramathi-last-active-" + site, NOTE = "veeramathi-idle-note-" + site;
  const store = (fn, fallback) => { try { return fn(); } catch { return fallback; } };   // storage can be blocked: then the page simply has no idle sign-out
  const read = () => store(() => Number(localStorage.getItem(KEY)), 0);
  const write = (t) => store(() => localStorage.setItem(KEY, String(t)));
  const expired = () => { const last = read(); return last > 0 && Date.now() - last > LIMIT; };

  let busy = false;
  async function check() {
    if (busy) return;
    if (!read()) { write(Date.now()); return; }   // first visit since this feature: start the clock now
    if (!expired()) return;
    busy = true;
    try {
      const { data } = await client.auth.getSession();
      if (data && data.session) {
        store(() => sessionStorage.setItem(NOTE, String(minutes)));
        if (typeof forgetAccountsTab === "function") forgetAccountsTab();   // shared.js: the next login starts on the Overview
        write(Date.now());   // so the reloaded page does not find it expired again
        await client.auth.signOut({ scope: "local" });
        location.reload();
        return;
      }
      write(Date.now());   // not signed in: nothing to close, just start over
    } catch { /* offline or storage trouble: try again at the next check */ } finally { busy = false; }
  }

  let lastWrite = 0;
  const touch = () => {
    if (expired()) { check(); return; }   // too late: this touch must not revive the session
    const now = Date.now();
    if (now - lastWrite < 5000) return;   // a mouse move fires many times a second
    lastWrite = now; write(now);
  };
  for (const name of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"]) window.addEventListener(name, touch, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  window.addEventListener("pageshow", check);
  window.addEventListener("focus", check);
  setInterval(check, 20000);
  check();

  // The reason, shown on the login card after the reload.
  const minutesNoted = store(() => sessionStorage.getItem(NOTE), null);
  if (minutesNoted) {
    store(() => sessionStorage.removeItem(NOTE));
    setTimeout(() => {   // after the page's own start-up has cleared the card's message
      const box = document.getElementById("gate-status");
      if (box) { box.textContent = `Signed out: no activity for ${minutesNoted} minutes. Please log in again.`; box.className = "status ok"; }
    }, 700);
  }
})();
