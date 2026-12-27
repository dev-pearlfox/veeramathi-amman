// The mobile-number gate. The number is checked by the database function (board-data.js fetchBoard); nothing is stored but the number itself,
// on this device only, so the person does not retype it next time. Log out forgets it.

const PHONE_KEY = "nb-phone";
const gateMsg = (text) => { $("nb-gate-msg").textContent = text; };

function applyGateText() {
  $("nb-gate-title").textContent = t("title");
  $("nb-gate-head").textContent = t("gateHead");
  $("nb-gate-hint").textContent = t("gateHint");
  $("nb-phone").placeholder = t("mobile");
  $("nb-enter").textContent = t("enter");
  if (lockLeft()) paintLockWords();   // the language was changed while the lock timer runs: its words follow
}

// The lock timer. The database says how many seconds are left (wait_seconds, noticeboard-setup.sql); an older database says nothing and only the
// words show. The button stays off until the time is up, then the message goes. The ticking number is hidden from screen readers (aria-hidden):
// the message above it is read once.
let lockEndsAt = 0, lockTick = null;
const lockLeft = () => Math.max(0, Math.ceil((lockEndsAt - Date.now()) / 1000));
const clockText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function paintLockWords() { gateMsg(t("locked")); paintLockTime(); }
function paintLockTime() {
  const left = lockLeft();
  if (!left) { stopLock(); return; }
  $("nb-gate-timer").textContent = t("lockedWait").replace("{time}", clockText(left));
}
function startLock(seconds) {
  lockEndsAt = Date.now() + Math.min(seconds, 3600) * 1000;
  $("nb-gate-timer").hidden = false; $("nb-enter").disabled = true;
  paintLockWords();
  clearInterval(lockTick); lockTick = setInterval(paintLockTime, 1000);
}
function stopLock() {
  clearInterval(lockTick); lockEndsAt = 0;
  $("nb-gate-timer").hidden = true; $("nb-enter").disabled = false; gateMsg("");
}

// Only digits, "+" and spaces: the number is typed, pasted or filled by the phone.
const cleanPhone = (v) => v.replace(/[^\d+\s]/g, "");
$("nb-phone").addEventListener("input", (e) => { const c = cleanPhone(e.target.value); if (c !== e.target.value) e.target.value = c; });

async function signIn(phone, remember) {
  if (phone.replace(/\D/g, "").length < 7) { gateMsg(t("tooShort")); return false; }
  $("nb-enter").disabled = true; gateMsg(t("checking"));
  try {
    const data = await fetchBoard(phone);
    if (data?.locked) {
      if (Number(data.wait_seconds) > 0) startLock(Number(data.wait_seconds)); else gateMsg(t("locked"));
      return false;
    }   // too many wrong tries (noticeboard-setup.sql): the remembered number is kept, it was not judged wrong
    if (!data?.ok) { gateMsg(t("notFound")); localStorage.removeItem(PHONE_KEY); return false; }
    if (remember) localStorage.setItem(PHONE_KEY, phone);
    gateMsg(""); showBoard(data); return true;
  } catch { gateMsg(t("offline")); return false; }
  finally { $("nb-enter").disabled = lockLeft() > 0; }
}

$("nb-gate-form").addEventListener("submit", (e) => { e.preventDefault(); signIn($("nb-phone").value.trim(), true); });
$("nb-logout").addEventListener("click", () => {
  localStorage.removeItem(PHONE_KEY); boardData = null; searchText = ""; $("nb-search").value = ""; $("nb-phone").value = "";
  $("nb-board").hidden = true; $("nb-gate").hidden = false;
});

applyGateText(); setBoardLang(boardLang);
// The gate starts hidden: a returning visitor goes straight to the board (no flash of the sign-in card); if that fails, the gate appears.
const rememberedPhone = localStorage.getItem(PHONE_KEY);
(rememberedPhone ? signIn(rememberedPhone, false) : Promise.resolve(false)).then((entered) => { if (!entered) $("nb-gate").hidden = false; });
