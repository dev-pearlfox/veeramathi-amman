// The Download button of the invitation preview, part 2: wraps the pages read by invitation-docx.js into a real Word file (.docx,
// a ZIP of XML files made by docx-zip.js, no library needed). One booklet page is one 9 x 12 in Word page, in page order, without the
// folding padding pages. It reads the pages as they are in the preview, so edits made there are included.

const INV_DOCX_W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
const INV_DOCX_PARTS = [
  { name: "[Content_Types].xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>` },
  { name: "_rels/.rels", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
  { name: "word/_rels/document.xml.rels", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/></Relationships>` },
  { name: "word/styles.xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${INV_DOCX_W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${DX_FACES[800].name}" w:hAnsi="${DX_FACES[800].name}" w:eastAsia="${DX_FACES[800].name}" w:cs="${DX_FACES[800].name}"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ta-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>` },
  { name: "word/settings.xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings ${INV_DOCX_W}><w:embedTrueTypeFonts/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>` },
];

// The booklet pages on screen, in page order, without the blank padding pages (they must be laid out: see downloadInvitationWord).
const invMeasuredPages = () => [...$("inv-sheets").querySelectorAll(".inv-page")].sort((a, b) => Number(a.dataset.page) - Number(b.dataset.page)).filter((p) => !invIsPaddingPage(p));

function invDocxBytes(pages, fonts, pictures) {
  const env = { pictures, ids: { next: 1 } }, parts = pages.map((page, i) => invDocxPage(page, i + 1, i === pages.length - 1, env));
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${INV_DOCX_W}><w:body>${parts.map((p) => p.xml).join("")}${parts[parts.length - 1].lastSectPr}</w:body></w:document>`;
  const picturesRels = [...pictures.values()].map(({ ext, n }) => `<Relationship Id="rId${10 + n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${n}.${ext}"/>`).join("");
  const fixed = INV_DOCX_PARTS.map((part) => (part.name === "word/_rels/document.xml.rels" ? { ...part, text: part.text.replace("</Relationships>", `${picturesRels}</Relationships>`) } : part));
  const media = [...pictures.values()].map(({ ext, n, bytes }) => ({ name: `word/media/image${n}.${ext}`, bytes }));
  return zipStore([...fixed, ...dxFontParts(fonts, INV_DOCX_W), ...media, { name: "word/document.xml", text: documentXml }]);
}

async function downloadInvitationWord() {
  invEnsureBuilt();
  const box = $("inv-sheets");
  box.classList.add("inv-measuring");   // every page laid out at real size, so the browser can say where everything is
  document.documentElement.style.setProperty("--inv-zoom", "1");
  void box.offsetWidth;
  await document.fonts.ready;
  const pages = invMeasuredPages(), [fonts, pictures] = await Promise.all([dxLoadFonts(), dxLoadPictures(pages)]);
  let bytes;
  try { bytes = invDocxBytes(pages, fonts, pictures); }
  finally { box.classList.remove("inv-measuring"); invFitPage(); }
  const title = `Invitation ${invFunctionLabel(invPickedFunction())}`;
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `${title.replace(/[\\/:*?"<>|]/g, "-")}.docx` });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("inv-bar-download").addEventListener("click", downloadInvitationWord);
