// One small popup for the whole project: "are you sure?", "check these details" and "type a name". Shared by the Dashboard
// (confirming Add New Function) and the Accounts page (adding / deleting a tab). Styles: confirm-dialog.css.
//
//   const answer = await askDialog({
//     title: "Confirm new function",
//     message: "Check these details.",                  // optional sentence under the title
//     rows: [["Function name", "தை திருவிழா"], ...],    // optional label / value list
//     extra: (box) => { box.append(myOwnNode); },        // optional: fill an empty block under the rows (the caller keeps its own state)
//     input: { label: "Tab name", maxlength: 80, validate: (v) => v ? "" : "Type a name" },   // optional text box
//     okText: "Confirm", cancelText: "Cancel",
//     danger: true,                                      // red OK button, focus starts on Cancel
//   });
//   answer is null when cancelled (Cancel button, Esc, click outside), else { value } (value = the typed text, if there was an input).
//
// It builds a native <dialog> and shows it with showModal(): the browser keeps the focus inside it and closes it on Esc.
// Only textContent is used, so a name typed by a user can never inject markup. No dependency on any page script.

(function () {
  let counter = 0;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  window.askDialog = function askDialog({ title, message = "", rows = [], extra = null, input = null, okText = "OK", cancelText = "Cancel", danger = false }) {
    return new Promise((resolve) => {
      const id = "ask-dialog-" + ++counter;
      const dialog = make("dialog", "ask-dialog" + (danger ? " ask-danger" : ""));
      dialog.setAttribute("aria-labelledby", id + "-title");
      const form = make("form", "ask-form");
      form.noValidate = true;
      const heading = make("h2", "ask-title", title);
      heading.id = id + "-title";
      form.append(heading);
      if (message) form.append(make("p", "ask-message", message));

      if (rows.length) {
        const list = make("dl", "ask-rows");
        rows.forEach(([label, value]) => list.append(make("dt", "", label), make("dd", "", String(value))));
        form.append(list);
      }

      if (extra) {
        const block = make("div", "ask-extra");
        extra(block);
        form.append(block);
      }

      let box = null, error = null;
      if (input) {
        const label = make("label", "ask-label", input.label);
        box = make("input", "ask-input");
        box.type = "text";
        if (input.maxlength) box.maxLength = input.maxlength;
        if (input.placeholder) box.placeholder = input.placeholder;
        label.append(box);
        error = make("p", "ask-error");
        error.setAttribute("role", "alert");
        form.append(label, error);
      }

      const cancel = make("button", "ask-btn ask-cancel", cancelText);
      cancel.type = "button";
      const ok = make("button", "ask-btn ask-ok", okText);
      ok.type = "submit";
      const actions = make("div", "ask-actions");
      actions.append(cancel, ok);
      form.append(actions);
      dialog.append(form);

      let result = null;
      cancel.addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });   // a click on the dark area outside
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (box) {
          const problem = input.validate ? input.validate(box.value.trim()) : "";
          if (problem) { error.textContent = problem; box.focus(); return; }
          result = { value: box.value.trim() };
        } else {
          result = { value: undefined };
        }
        dialog.close();
      });
      if (box) box.addEventListener("input", () => { error.textContent = ""; });
      dialog.addEventListener("close", () => { dialog.remove(); resolve(result); });

      document.body.append(dialog);
      dialog.showModal();
      (box || (danger ? cancel : ok)).focus();   // a delete never starts with its red button under Enter
    });
  };
})();
