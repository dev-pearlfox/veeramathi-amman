// The fonts of the Word download. The preview uses Noto Sans Tamil (and Noto Serif Tamil on the cover), which Word does not have, so
// the .docx carries its own copy of each weight it uses (files in fonts/, SIL Open Font License: embedding is allowed).
// Word has only regular and bold, so every weight is its own font family with the style Regular ("Noto Sans Tamil SemiBold" ...):
// the files in fonts/ were renamed that way (their letter shapes are Google's), and no text is ever marked bold.
// An embedded font in a .docx is the font file with its first 32 bytes XOR-ed with a GUID (Word's "obfuscation"), saved as .odttf.

const DX_FACES = {
  500: { name: "Noto Sans Tamil Medium", file: "NotoSansTamil-500.ttf" },
  600: { name: "Noto Sans Tamil SemiBold", file: "NotoSansTamil-600.ttf" },
  700: { name: "Noto Sans Tamil Bold", file: "NotoSansTamil-700.ttf" },
  800: { name: "Noto Sans Tamil ExtraBold", file: "NotoSansTamil-800.ttf" },
  serif: { name: "Noto Serif Tamil ExtraBold", file: "NotoSerifTamil-800.ttf" },
};

// The face the browser really drew: Serif only exists in 800 here; the Sans weights round to the nearest one (900 is drawn as 800).
function dxFace(family, weight) {
  if (/Serif/.test(family)) return DX_FACES.serif;
  return DX_FACES[weight < 550 ? 500 : weight < 650 ? 600 : weight < 750 ? 700 : 800];
}

async function dxLoadFonts() {
  return Promise.all(Object.values(DX_FACES).map(async (face) => ({ face, bytes: await dxFetchBytes(`fonts/${face.file}`) })));   // dxFetchBytes: docx-pictures.js
}

function dxObfuscate(bytes, guid) {
  const key = guid.replace(/[{}-]/g, "").match(/../g).map((h) => parseInt(h, 16)).reverse(), out = bytes.slice();
  for (let i = 0; i < 32; i++) out[i] ^= key[i % 16];
  return out;
}

const DX_REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

// The parts of the .docx that carry the fonts: the font files, the font table, and its list of relationships.
// `namespaces` is the xmlns list of the document (it must include w: and r:).
function dxFontParts(loaded, namespaces) {
  const guid = (i) => `{00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}}`;
  const files = loaded.map(({ bytes }, i) => ({ name: `word/fonts/font${i + 1}.odttf`, bytes: dxObfuscate(bytes, guid(i)) }));
  const table = loaded.map(({ face }, i) => `<w:font w:name="${face.name}"><w:charset w:val="00"/><w:family w:val="auto"/><w:pitch w:val="variable"/><w:embedRegular r:id="rId${i + 1}" w:fontKey="${guid(i)}"/></w:font>`).join("");
  return [
    ...files,
    { name: "word/fontTable.xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:fonts ${namespaces}>${table}</w:fonts>` },
    { name: "word/_rels/fontTable.xml.rels", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${loaded.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${DX_REL_NS}/font" Target="fonts/font${i + 1}.odttf"/>`).join("")}</Relationships>` },
  ];
}
