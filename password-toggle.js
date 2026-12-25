// An eye button at the right end of every password box: press it to show what you typed, press again to hide it.
// Shared by the Accounts page and the Dashboard (the styles are in password-toggle.css).
//
// It adds itself to every <input type="password"> on the page, now and later (the Dashboard builds its change-password
// cards with JS after load), so no page has to remember to ask for it.

// Every password is PW_MIN to PW_MAX characters, letters and digits (owner, 22 Dec: at most 10; 25 Dec: 10 to 15). The box is made just wide enough for that many BIG characters; the
// typed characters are drawn by this file (one fixed-width cell each, so each new one can slide up into its cell) and the real
// <input> underneath keeps doing the typing, the limit, the caret keys and the password manager.
const PW_MIN = 10, PW_MAX = 15;   // Supabase needs at least 10; admin.js checks both

(function () {
  const EYE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.6 18.6 0 0 1 4.1-5.1M9.9 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

  function setShown(input, button, shown) {
    input.type = shown ? "text" : "password";
    button.innerHTML = shown ? EYE_OFF : EYE;
    button.setAttribute("aria-pressed", String(shown));
    button.setAttribute("aria-label", shown ? "Hide password" : "Show password");
    input._pwDraw?.();
  }

  // Draws what is typed: one cell per character (the character itself while the eye is on, a dot while hidden), plus our own caret
  // and selection, because the input's own text is transparent. `slideIdx` = the cell that just got a typed character.
  function addSlideText(input, wrap) {
    input.maxLength = PW_MAX;
    wrap.style.setProperty("--pw-max", PW_MAX);   // the CSS sizes the box from this, so the number lives only here
    const cells = document.createElement("span");
    cells.className = "pw-cells";
    cells.setAttribute("aria-hidden", "true");
    const caret = document.createElement("span");
    caret.className = "pw-caret";
    caret.setAttribute("aria-hidden", "true");
    wrap.append(cells, caret);

    const draw = (slideIdx = -1) => {
      const text = input.value;
      const shown = input.type === "text";
      const from = input.selectionStart ?? text.length;
      const to = input.selectionEnd ?? from;
      while (cells.children.length > text.length) cells.lastChild.remove();
      while (cells.children.length < text.length) cells.appendChild(document.createElement("span")).className = "pw-ch";
      [...cells.children].forEach((cell, i) => {
        cell.textContent = shown ? text[i] : "\u2022";
        cell.classList.toggle("pw-dot", !shown);
        cell.classList.toggle("pw-sel", i >= from && i < to);
        if (i === slideIdx) { cell.classList.remove("pw-rise"); void cell.offsetWidth; cell.classList.add("pw-rise"); }   // restart the slide-up
      });
      caret.style.setProperty("--i", from);
      caret.hidden = document.activeElement !== input || from !== to;
    };
    input._pwDraw = draw;

    input.addEventListener("input", (e) => draw(e.inputType?.startsWith("insert") ? (input.selectionStart ?? 1) - 1 : -1));
    ["focus", "blur", "keyup", "select"].forEach((name) => input.addEventListener(name, () => draw()));
    document.addEventListener("selectionchange", () => { if (document.activeElement === input) draw(); });
    // The browser puts a tapped caret where ITS letters would be; ours are fixed-width cells, so place it by the cell that was tapped.
    input.addEventListener("pointerup", (e) => setTimeout(() => {
      if (input.selectionStart !== input.selectionEnd) return;   // a dragged selection is left alone
      const style = getComputedStyle(input);
      const pad = parseFloat(style.paddingLeft), cell = (wrap.getBoundingClientRect().width - pad - parseFloat(style.paddingRight)) / PW_MAX;   // one cell's width (it shrinks on a narrow phone)
      const at = Math.min(input.value.length, Math.max(0, Math.round((e.clientX - input.getBoundingClientRect().left - pad) / cell)));
      input.setSelectionRange(at, at);
      draw();
    }));
    // Typing past the limit: the box flashes and a note says why (the browser just ignores the key otherwise).
    input.addEventListener("beforeinput", (e) => {
      const adds = e.inputType?.startsWith("insert") && (e.data ?? " ").length > 0;
      if (adds && input.value.length - ((input.selectionEnd ?? 0) - (input.selectionStart ?? 0)) >= PW_MAX) {
        wrap.classList.remove("pw-limit"); void wrap.offsetWidth; wrap.classList.add("pw-limit");
        wrap.dataset.limitNote = `Only ${PW_MAX} characters`;
      }
    });
    draw();
  }

  function addToggle(input) {
    if (input.dataset.pwToggle) return;           // already has its eye
    input.dataset.pwToggle = "1";
    const wrap = document.createElement("span");
    wrap.className = "pw-field";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const button = document.createElement("button");
    button.type = "button";                       // never submits the form
    button.className = "pw-toggle";
    setShown(input, button, false);
    // mousedown is stopped so the box keeps its cursor (and, on a phone, its keyboard) while the eye is pressed
    button.addEventListener("mousedown", (e) => e.preventDefault());
    button.addEventListener("click", () => setShown(input, button, input.type === "password"));
    wrap.appendChild(button);
    addSlideText(input, wrap);
    // A form that clears itself after a successful change goes back to hidden, so the next person doesn't see a typed password.
    input.form?.addEventListener("reset", () => setShown(input, button, false));
  }

  const addAll = () => document.querySelectorAll('input[type="password"]').forEach(addToggle);
  addAll();
  new MutationObserver(addAll).observe(document.documentElement, { childList: true, subtree: true });
})();
