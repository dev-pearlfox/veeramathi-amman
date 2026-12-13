// The pictures of the Word download: every <img> of a preview page (corner ornaments, toran, dancers, peacocks, the deity photos)
// goes into the .docx as a picture placed at the exact box the browser drew it in, behind the text, flipped and grey the way the
// preview shows it. (A blend mode, "multiply", has no Word equivalent: the near-white picture background stays, on the white page.)

const dxPictureType = (src) => (src.split("?")[0].match(/\.(png|jpe?g)$/i)?.[1] ?? "").toLowerCase().replace("jpeg", "jpg");   // svg files are only in hidden ornaments
const dxPageImages = (page) => [...page.querySelectorAll("img")].filter((img) => !dxHidden(img) && dxPictureType(img.currentSrc));

async function dxFetchBytes(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} did not load (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

// Every distinct picture of the pages, loaded once: Map(src -> { ext, bytes, n }); n numbers the file (media/image<n>.<ext>, rId<10 + n>).
async function dxLoadPictures(pages) {
  const sources = [...new Set(pages.flatMap((page) => dxPageImages(page).map((img) => img.currentSrc)))];
  return new Map(await Promise.all(sources.map(async (src, i) => [src, { ext: dxPictureType(src), bytes: await dxFetchBytes(src), n: i + 1 }])));
}

const dxEmu = (px) => Math.round(px * 9525);   // 1 px = 9525 EMU (English Metric Units, Word's drawing unit)

// One picture as an anchored drawing: positioned from the page corner, no text wrapping, behind the text.
function dxPictureXml(img, ctx, env) {
  const r = dxRect(img, ctx), s = getComputedStyle(img), pic = env.pictures.get(img.currentSrc), id = env.ids.next++;
  const m = new DOMMatrix(s.transform === "none" ? undefined : s.transform);   // the browser's flip (scaleX(-1) ...) is in the matrix
  const flips = `${m.a < 0 ? ' flipH="1"' : ""}${m.d < 0 ? ' flipV="1"' : ""}`, size = `cx="${dxEmu(r.width)}" cy="${dxEmu(r.height)}"`;
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${251658240 + id}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${dxEmu(r.left)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${dxEmu(r.top)}</wp:posOffset></wp:positionV><wp:extent ${size}/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Picture ${id}"/><wp:cNvGraphicFramePr/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${10 + pic.n}">${s.filter.includes("grayscale") ? "<a:grayscl/>" : ""}</a:blip><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm${flips}><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
}
