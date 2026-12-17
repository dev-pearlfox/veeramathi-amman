// The "Created" column of the Members page (தலைக்கட்டு and Donors), right after Roll No.: the day the person was added.
// Nothing is stored by the page: people.created_at is filled by the database itself (default now()) the moment a person is inserted,
// so every new member gets their date automatically. The day is shown as dd-mm-yyyy in Indian time, like the birth dates.
// Loaded before members.js. Used by renderRows (the cell and the filter) in members.js.

const createdDateText = (p) => {
  const when = p.created_at ? new Date(p.created_at) : null;
  if (!when || Number.isNaN(when.getTime())) return "";
  return when.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, "-");
};

const createdCell = (p) => `<td class="created-cell">${createdDateText(p)}</td>`;
