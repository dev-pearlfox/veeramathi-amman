// Arriving from the + button of the Accounts page (add-member-fab.js): members.html?add=thalaikattu or ?add=others.
// Opens that list, turns editing on, and puts the cursor in the add row's name box, so the person only has to type.
// The ?add= is removed from the address at once, so reloading the page does not turn editing on again.
// Loaded before members.js, which calls it after the members are loaded (it uses switchGroup, setMasterLocked and GROUP_LABELS from there).

async function arriveToAddMember() {
  const group = new URLSearchParams(location.search).get("add");
  if (!Object.hasOwn(GROUP_LABELS, group)) return;
  history.replaceState(null, "", location.pathname);
  if (group !== activeGroup) await switchGroup(group);
  setMasterLocked(false);
  const name = $("new-m-name");
  name.focus({ preventScroll: true });
  name.scrollIntoView({ block: "center", behavior: "smooth" });
}
