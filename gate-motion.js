// Motion of the login gate, shared by the Accounts page and the Dashboard (the styles are in password-toggle.css):
//   wrong password -> shakePasswordBox(): the password box shakes and, for 1 second, says why ("Invalid") instead of the dots;
//                     then it goes back to the dots (the button blinks red as well, in each app.js)
//   right password -> coverPasswordBox(): the button (now saying "Success") slides up onto the password box and grows to exactly its size
//   resetPasswordCover() puts the button back once the gate has left.

//   landing        -> when the gate is revealed (its .gate-pending class goes), .gate-landing is on for LANDING_MS so gate-landing.css can
//                     bring the items of the card in one by one (the card itself has its own transition in entrance.css)

const LANDING_MS = 2400;   // the last item starts at 0.5s + 4 x 0.16s and takes 0.7s, so about 1.9s; a little spare
const gateEl = document.getElementById("gate");
if (gateEl) {
  new MutationObserver((_, observer) => {
    if (gateEl.classList.contains("gate-pending")) return;
    observer.disconnect();
    gateEl.classList.add("gate-landing");
    setTimeout(() => gateEl.classList.remove("gate-landing"), LANDING_MS);
  }).observe(gateEl, { attributes: true, attributeFilter: ["class"] });
}

const boxOf = (input) => input.closest(".pw-field") ?? input;

const PW_MESSAGE_MS = 1000;
// Supabase says "Invalid login credentials"; the box only has room for one short word. Any other trouble (no network ...) says "Sign-in failed".
const shortReason = (message) => (/invalid/i.test(message) ? "Invalid" : "Sign-in failed");
let messageTimer;
function shakePasswordBox(input, message = "") {
  const box = boxOf(input);
  box.classList.remove("pw-wrong");
  void box.offsetWidth;   // restart the animation on every wrong try
  box.classList.add("pw-wrong");
  setTimeout(() => box.classList.remove("pw-wrong"), 700);
  if (!message) return;
  let note = box.querySelector(".pw-msg");
  if (!note) { note = document.createElement("span"); note.className = "pw-msg"; note.setAttribute("role", "alert"); box.appendChild(note); }
  note.textContent = shortReason(message);
  box.classList.add("pw-showmsg");
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => box.classList.remove("pw-showmsg"), PW_MESSAGE_MS);
}

function coverPasswordBox(button, input) {
  const box = boxOf(input).getBoundingClientRect();
  const from = button.getBoundingClientRect();
  // Pin the size in pixels first, so the width / height have something to grow FROM (they cannot animate from fit-content).
  button.style.width = from.width + "px";
  button.style.height = from.height + "px";
  void button.offsetWidth;
  button.classList.add("gate-covering");
  button.style.width = box.width + "px";
  button.style.height = box.height + "px";
  // The button stays centred as it widens, so only the centres need lining up; its top edge stays put while it grows downward.
  button.style.translate = `${box.left + box.width / 2 - (from.left + from.width / 2)}px ${box.top - from.top}px`;
}

function resetPasswordCover(button) {
  button.classList.remove("gate-covering");   // its transition goes with it, so the reset is instant
  button.style.width = button.style.height = button.style.translate = "";
}
