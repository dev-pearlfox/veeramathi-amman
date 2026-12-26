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
}

// Only digits, "+" and spaces: the number is typed, pasted or filled by the phone.
const cleanPhone = (v) => v.replace(/[^\d+\s]/g, "");
$("nb-phone").addEventListener("input", (e) => { const c = cleanPhone(e.target.value); if (c !== e.target.value) e.target.value = c; });

async function signIn(phone, remember) {
  if (phone.replace(/\D/g, "").length < 7) { gateMsg(t("tooShort")); return false; }
  $("nb-enter").disabled = true; gateMsg(t("checking"));
  try {
    const data = await fetchBoard(phone);
    if (data?.locked) { gateMsg(t("locked")); return false; }   // too many wrong tries (noticeboard-setup.sql): the remembered number is kept, it was not judged wrong
    if (!data?.ok) { gateMsg(t("notFound")); localStorage.removeItem(PHONE_KEY); return false; }
    if (remember) localStorage.setItem(PHONE_KEY, phone);
    gateMsg(""); showBoard(data); return true;
  } catch { gateMsg(t("offline")); return false; }
  finally { $("nb-enter").disabled = false; }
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
