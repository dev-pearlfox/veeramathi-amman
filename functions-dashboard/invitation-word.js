// The Download button of the invitation preview: the booklet as a Word file (.doc) to edit on your own computer.
// Word opens a file of HTML with Word's page settings in it, so no library is needed. The text, titles and tables are real
// Word content; the look is simpler than the preview (no frame, corner ornaments or pictures, which Word cannot take from a
// web address). One booklet page is one 9 x 12 in Word page, in page order, without the folding padding pages. It reads the
// pages as they are in the preview, so edits made there are included.

const INV_WORD_CSS = `
  @page Section1 { size: 9in 12in; margin: 0.6in; mso-page-orientation: portrait; }
  div.Section1 { page: Section1; }
  body { font-family: "Latha", "Nirmala UI", "Tamil Sangam MN", "Noto Sans Tamil", Arial, sans-serif; font-size: 10.5pt; }
  p { margin: 0 0 4pt; }
  h1, h2, h3, .inv-center, .inv-cover-year, .inv-cover-name, .inv-cover-date, .inv-cover-mark, .inv-verse, .inv-note, .inv-program-title, .inv-program-date, .inv-program-note, .inv-request-title, .inv-signoff, .pageno { text-align: center; }
  h1 { font-size: 20pt; } h2 { font-size: 15pt; } h3 { font-size: 12pt; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0; }
  td, th { border: 1px solid #000; padding: 1pt 4pt; font-size: 10pt; }
  .inv-plain td, .inv-contacts td { border: none; }
  tr.inv-gap td { border-left: none; border-right: none; height: 6pt; }
  td.n, td.r, th { text-align: center; }
  td.amt { text-align: right; }
  .pageno { font-weight: bold; margin-top: 10pt; }
`;

// One page's content as plain Word-friendly HTML: no pictures, no inline styles except the column widths, which move onto the cells.
function invWordPage(page, pageBreak) {
  const body = page.querySelector(".inv-body").cloneNode(true);
  body.querySelectorAll("img").forEach((img) => img.remove());
  const widths = new Map([...body.querySelectorAll("table")].map((table) => [table, [...table.querySelectorAll("col")].map((col) => col.style.width)]));
  [body, ...body.querySelectorAll("*")].forEach((el) => { el.removeAttribute("style"); el.removeAttribute("contenteditable"); });
  widths.forEach((columns, table) => {   // a column's width goes on the cells of the first row (Word follows that row)
    table.querySelector("colgroup")?.remove();
    [...(table.querySelector("tr")?.children ?? [])].forEach((cell, i) => { if (columns[i]) cell.style.width = columns[i]; });
  });
  const number = page.querySelector(".inv-badge")?.textContent;
  return `<div${pageBreak ? ' style="page-break-before: always"' : ""}>${body.innerHTML}${number ? `<p class="pageno">${number}</p>` : ""}</div>`;
}

function invWordDocument(title) {
  const pages = invPagesInOrder().map((page, i) => invWordPage(page, i > 0)).join("\n");
  return `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>${INV_WORD_CSS}</style></head>
<body><div class="Section1">
${pages}
</div></body></html>`;
}

function downloadInvitationWord() {
  invEnsureBuilt();
  const title = `Invitation ${invFunctionLabel(invPickedFunction())}`;
  const url = URL.createObjectURL(new Blob([invWordDocument(title)], { type: "application/msword;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `${title.replace(/[\\/:*?"<>|]/g, "-")}.doc` });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("inv-bar-download").addEventListener("click", downloadInvitationWord);
